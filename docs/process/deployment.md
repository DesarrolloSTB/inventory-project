# Deployment guide

Jira: [IP-50](https://brunosapedro123.atlassian.net/browse/IP-50) · Architecture: [ADR-0011](../adr/decision-log.md#adr-0011--despliegue-vercel--neon-con-respaldo-en-docker-compose-ip-28) · [ADR-0012](../adr/ADR-0012-modular-monolith-turborepo.md)

The cloud deployment uses two separate environments (**QA** on `test` and **Prod** on `main`), while `dev` stays local only:

- **Neon** (PostgreSQL 16): one separate Neon project per environment.
- **Render** (`apps/realtime`): persistent WebSocket (Socket.IO) service per environment (`render.yaml` for Prod; manual service for QA).
- **Vercel** (`apps/web`): two separate Vercel projects from the same repository (Next.js 16 web application and Route Handlers).

Per ADR-0011, `apps/soap` and `apps/grpc` run only locally and are not deployed to the cloud.

---

## Environments

| Environment | Branch | Purpose | Deployment |
| --- | --- | --- | --- |
| Local | `dev` | Integration of finished `feature/*` and `fix/*` branches | Local only (never deployed to the cloud) |
| QA | `test` | Staging verification before production | Separate Neon project, manual Render service, Vercel QA project |
| Prod | `main` | Live delivery environment | Separate Neon project, Render via `render.yaml`, Vercel Prod project |

Promotion flow: `feature/*` / `fix/*` -> `dev` -> `test` (QA) -> `main` (Prod), always by pull request. Deploy and verify **QA** before promoting or deploying to **Prod**, and generate different secrets for each environment.

---

## 1. Prepare Neon (database, migrations, and seed)

1. Create **one separate Neon project per environment** (one for QA, one for Prod). Do **not** use a Neon branch: a branch copies the parent database data, so `pnpm db:seed` does nothing when users already exist and QA would inherit the Prod passwords.
2. Copy **both** connection strings from the Neon dashboard of that environment:
   - **Pooled connection string** (host contains `-pooler`, PgBouncer transaction mode): use this as `DATABASE_URL` in **Vercel** so serverless invocations share pooled connections.
   - **Direct (unpooled) connection string** (no `-pooler` in the host): use this locally as `DATABASE_URL` when running `pnpm db:deploy` and `pnpm db:seed`, because `prisma migrate deploy` uses DDL and advisory locks that require a direct PostgreSQL connection rather than a transaction-mode pooler.
3. Generate **different** shared secrets locally for each environment (never commit them or paste them into docs):

   ```bash
   openssl rand -base64 32   # AUTH_SECRET
   openssl rand -base64 32   # REALTIME_INTERNAL_SECRET
   openssl rand -base64 32   # SUPPLIER_WEBHOOK_SECRET
   ```

4. Run the Prisma migrations and initial seed from the repository root using that environment's **direct** connection string in your shell (do not put QA or Prod credentials in `.env`), then **close the terminal** afterwards so `DATABASE_URL` (and `SEED_*_PASSWORD`) do not leak into later local commands:

   ```bash
   export DATABASE_URL="postgresql://<user>:<password>@<endpoint>.<region>.aws.neon.tech/<db>?sslmode=require"
   export SEED_ADMIN_PASSWORD="<strong-admin-password>"
   export SEED_OPERATOR_PASSWORD="<strong-operator-password>"

   pnpm db:deploy
   pnpm db:seed
   ```

   On Windows PowerShell:

   ```powershell
   $env:DATABASE_URL="postgresql://<user>:<password>@<endpoint>.<region>.aws.neon.tech/<db>?sslmode=require"
   $env:SEED_ADMIN_PASSWORD="<strong-admin-password>"
   $env:SEED_OPERATOR_PASSWORD="<strong-operator-password>"

   pnpm db:deploy
   pnpm db:seed
   ```

   `pnpm db:seed` only inserts demo users, categories, suppliers, products, and opening movements when the `User` table is empty.

---

## 2. Deploy `apps/realtime` on Render

[`render.yaml`](../../render.yaml) stays for **Prod** and defines one free Node 22 Web Service (`inventory-realtime`) watching the `main` branch:

- **Build command:** `pnpm install --frozen-lockfile --prod --filter @inventory/realtime...` (installs only `@inventory/realtime` and `@inventory/schemas`, keeps `tsx` from `dependencies`, and avoids running `packages/db`'s `prisma generate` postinstall where `prisma` is a `devDependency`).
- **Start command:** `pnpm --filter @inventory/realtime start`
- **Health check:** `/health` (Render sets `PORT` automatically).
- **Node version:** `NODE_VERSION=22`.

Steps (once for QA, then for Prod):

1. For **QA**, create a Render Web Service **by hand** from the GitHub repository on branch `test` with the exact same build command, start command, health check path (`/health`), and `NODE_VERSION=22`. For **Prod**, create a **Blueprint** (or Web Service) using [`render.yaml`](../../render.yaml) on branch `main`.
2. In the service **Environment** settings of that environment, enter the two variables marked `sync: false` in `render.yaml`:
   - `REALTIME_INTERNAL_SECRET`: the secret generated in Step 1 for that environment.
   - `ALLOWED_ORIGINS`: temporary placeholder (for example `http://localhost:3000`) until Vercel assigns that environment's URL; you will update this in Step 4.
3. Deploy and record the Render service URL (for example `https://inventory-realtime.onrender.com`), then verify `GET https://<render-url>/health` returns `{"status":"ok"}`.

---

## 3. Deploy `apps/web` on Vercel

Create **two Vercel projects** from the same GitHub repository (both with **Root Directory** set to `apps/web` and **Node.js Version** set to `22`): one for **QA** (**Production Branch** `test`) and one for **Prod** (**Production Branch** `main`).

For each project:

1. Leave the default Framework Preset (Next.js), Install Command (`pnpm install` from the monorepo root, which runs `packages/db`'s `prisma generate` postinstall), Build Command, and Output Directory (`.next`). [`apps/web/vercel.json`](../../apps/web/vercel.json) only limits automatic deployments to `test` and `main`, so `dev`, `feature/*` and `fix/*` are never deployed; Vercel's defaults handle the monorepo layout, `apps/web/next.config.ts` transpiles `@inventory/ui`, `@inventory/schemas`, and `@inventory/db` via `transpilePackages`, and `turbo.json` already passes all build environment variables.
2. Add the environment variables listed in Section 5 **only in the Production scope** of that project, so preview deployments of other branches have no database. Use that environment's pooled `DATABASE_URL` (`-pooler`), its own `REALTIME_URL` from Step 2, and its own secrets; leave `SOAP_URL` unset.
3. Deploy and record the assigned Vercel URL (for example `https://inventory-web-qa.vercel.app` for QA or `https://inventory-web.vercel.app` for Prod).

---

## 4. Resolve the circular dependency (`ALLOWED_ORIGINS` and `REALTIME_URL`)

Vercel and Render each depend on the other's URL in each environment:

- **Vercel** needs `REALTIME_URL` (that environment's Render URL) to connect browsers and push `POST /events` updates. In `apps/web/src/proxy.ts`, the Vercel app already accepts writes (`POST`, `PATCH`, `DELETE`) from its own host (`URL.parse(origin)?.host !== request.headers.get("host")`), so `ALLOWED_ORIGINS` on Vercel is only needed for CORS (and cross-origin writes) from other origins.
- **Render** needs `ALLOWED_ORIGINS` set to the exact Vercel origin of that environment (e.g., `https://inventory-web.vercel.app`, with no trailing slash), because `apps/realtime/src/server.ts` checks `cors.origin` and `allowRequest` before accepting WebSocket connections.

To break the cycle cleanly in each environment:

1. Deploy **Render** first (with a placeholder `ALLOWED_ORIGINS`) to get `https://<render-url>`.
2. Deploy **Vercel** with `REALTIME_URL=https://<render-url>` to get `https://<vercel-url>`.
3. Set `ALLOWED_ORIGINS=https://<vercel-url>` (comma-separated if you add a custom domain) on **Render** (and on **Vercel** only if other origins must call `/api/*` via CORS).
4. Redeploy **Render** so `apps/realtime` reloads `ALLOWED_ORIGINS` at startup (and redeploy **Vercel** only if you changed `ALLOWED_ORIGINS` or `REALTIME_URL` after its first build).

---

## 5. Environment variables by service

Values are never stored in Git; configure them in each platform's dashboard or in your local shell during migration/seeding.

| Variable | Neon CLI (local) | Render (`apps/realtime`) | Vercel (`apps/web`) | Notes |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Required (direct) | — | Required (pooled) | Direct URL for `db:deploy` / `db:seed`; `-pooler` URL for Vercel runtime |
| `SEED_ADMIN_PASSWORD` | Required for seed | — | — | Initial password for `admin@inventory.example` |
| `SEED_OPERATOR_PASSWORD` | Required for seed | — | — | Initial password for `operator@inventory.example` |
| `AUTH_SECRET` | — | — | Required | Auth.js JWT cookie encryption key, unique per environment (`trustHost: true` is enabled in `auth.ts`) |
| `REALTIME_URL` | — | — | Required | Public Render URL of that environment (e.g. `https://<render-url>`) |
| `REALTIME_INTERNAL_SECRET` | — | Required (`sync: false`) | Required | Must match between Render and Vercel of that environment (different per environment) |
| `ALLOWED_ORIGINS` | — | Required (`sync: false`) | Optional | Exact Vercel origin(s) for WebSocket on Render (no trailing slash); on Vercel, only for CORS from other origins (same-host writes already pass `proxy.ts`) |
| `SUPPLIER_WEBHOOK_SECRET` | — | — | Required | HMAC-SHA256 secret for `POST /api/webhooks/supplier`, unique per environment |
| `SUPPLIER_WEBHOOK_SUPPLIER_ID` | — | — | Required | Supplier UUID created by seed (`0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a`) |
| `SUPPLIER_WEBHOOK_USER_EMAIL` | — | — | Required | Inactive webhook user email (`webhook@inventory.example`) |
| `GROQ_API_KEY` | — | — | Optional | Enables Qwen (Groq) for the smart search in /products and for the assistant. Without it, the search uses rules and the assistant answers 503. |
| `SOAP_URL` | — | — | Leave unset | Local-only SOAP service (`apps/soap`); see limits below |
| `PORT` | — | Set by Render | — | Injected automatically by Render |
| `NODE_VERSION` | — | `22` (`render.yaml`) | Project settings (22) | Matches Node.js 22 used in CI |

---

## 6. Post-deploy verification checklist

Deploy and verify **QA** (`test`) completely before deploying **Prod** (`main`). Run these checks on each environment:

1. **Health checks**
   - `GET https://<vercel-url>/api/health` returns `{"status":"ok","db":"connected"}`.
   - `GET https://<render-url>/health` returns `{"status":"ok"}` (may take ~30–60s if Render free tier is waking up).
2. **Sign-in and roles**
   - Open `/login` and sign in as `admin@inventory.example` -> redirects to `/dashboard` and shows KPIs.
   - Sign in as `operator@inventory.example` in a private window -> `/users` is blocked and `POST /api/products` returns `403`.
3. **CRUD**
   - As `ADMIN`, create a product in `/products`, edit it, reload the page to confirm persistence in Neon, and delete it.
4. **Live WebSocket alert**
   - Keep browser A signed in on `/dashboard`.
   - In browser B, register an `OUT` movement on `/movements/new` that brings a product's stock to or below `minStock` (on a fresh seed: `2` units of `SKU-004`).
   - Confirm browser A shows the `stock.low` alert and refreshes the dashboard numbers without a manual reload.

---

## 7. Cloud limits and architectural notes

- **In-memory rate limits:** [`login-attempts.ts`](../../apps/web/src/modules/auth/server/login-attempts.ts) (5 sign-in attempts/min per email) and [`rate-limit.ts`](../../apps/web/src/modules/ai/server/rate-limit.ts) (10/min per IP and 20/min total for `POST /api/public/ai/chat`) store their counters in `globalThis` memory per server process. On Vercel serverless functions, separate or recycled instances do not share memory, so throttling applies per warm instance rather than globally across all regions/instances.
- **Render free tier sleep:** Free Render Web Services spin down after ~15 minutes of inactivity and take ~30–60 seconds on cold start. If `apps/realtime` is sleeping when a movement is saved, `notifyMovement` in `apps/web/src/lib/realtime.ts` times out after 5 seconds without failing the database write (it logs a warning); once Render wakes up, open browsers reconnect automatically.
- **SOAP and gRPC are local-only (ADR-0011):** `apps/soap` and `apps/grpc` are not deployed in the cloud. Leave `SOAP_URL` unset on Vercel: `apps/web/src/lib/exchange-rate.ts` falls back to `http://localhost:4003` with a 2-second timeout, catches the connection failure, logs a warning, and returns `null`, so product detail pages still load and show `"Not available right now"` instead of the EUR price.
