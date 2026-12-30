# Deployment guide

Jira: [IP-50](https://brunosapedro123.atlassian.net/browse/IP-50) · Architecture: [ADR-0011](../adr/decision-log.md#adr-0011--despliegue-vercel--neon-con-respaldo-en-docker-compose-ip-28) · [ADR-0012](../adr/ADR-0012-modular-monolith-turborepo.md)

The cloud deployment splits the system across three managed services, all linked to the `main` branch:

- **Neon** (PostgreSQL 16): persistent database.
- **Render** (`apps/realtime` via [`render.yaml`](../../render.yaml)): persistent WebSocket (Socket.IO) service.
- **Vercel** (`apps/web`): Next.js 16 web application and Route Handlers.

Per ADR-0011, `apps/soap` and `apps/grpc` run only locally and are not deployed to the cloud.

---

## 1. Prepare Neon (database, migrations, and seed)

1. Create a PostgreSQL 16 project in Neon.
2. Copy **both** connection strings from the Neon dashboard:
   - **Pooled connection string** (host contains `-pooler`, PgBouncer transaction mode): use this as `DATABASE_URL` in **Vercel** so serverless invocations share pooled connections.
   - **Direct (unpooled) connection string** (no `-pooler` in the host): use this locally as `DATABASE_URL` when running `pnpm db:deploy` and `pnpm db:seed`, because `prisma migrate deploy` uses DDL and advisory locks that require a direct PostgreSQL connection rather than a transaction-mode pooler.
3. Generate the shared secrets locally (never commit them or paste them into docs):

   ```bash
   openssl rand -base64 32   # AUTH_SECRET
   openssl rand -base64 32   # REALTIME_INTERNAL_SECRET
   openssl rand -base64 32   # SUPPLIER_WEBHOOK_SECRET
   ```

4. Run the Prisma migrations and initial seed from the repository root using Neon's **direct** connection string in your shell (do not put production credentials in `.env`):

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

[`render.yaml`](../../render.yaml) defines one free Node 22 Web Service (`inventory-realtime`) watching the `main` branch:

- **Build command:** `pnpm install --frozen-lockfile --prod --filter @inventory/realtime...` (installs only `@inventory/realtime` and `@inventory/schemas`, keeps `tsx` from `dependencies`, and avoids running `packages/db`'s `prisma generate` postinstall where `prisma` is a `devDependency`).
- **Start command:** `pnpm --filter @inventory/realtime start`
- **Health check:** `/health` (Render sets `PORT` automatically).

Steps:

1. In Render, create a new **Blueprint** (or Web Service) from the GitHub repository on branch `main`.
2. In the service **Environment** settings, enter the two variables marked `sync: false` in `render.yaml`:
   - `REALTIME_INTERNAL_SECRET`: the secret generated in Step 1.
   - `ALLOWED_ORIGINS`: temporary placeholder (for example `http://localhost:3000`) until Vercel assigns the production URL; you will update this in Step 4.
3. Deploy and record the Render service URL (for example `https://inventory-realtime.onrender.com`), then verify `GET https://<render-url>/health` returns `{"status":"ok"}`.

---

## 3. Deploy `apps/web` on Vercel

1. In Vercel, import the GitHub repository and set **Root Directory** to `apps/web`. Keep the **Production Branch** set to `main`.
2. Leave the default Framework Preset (Next.js), Install Command (`pnpm install` from the monorepo root, which runs `packages/db`'s `prisma generate` postinstall), Build Command, and Output Directory (`.next`). No `apps/web/vercel.json` is needed because Vercel's defaults handle the monorepo layout, `apps/web/next.config.ts` transpiles `@inventory/ui`, `@inventory/schemas`, and `@inventory/db` via `transpilePackages`, and `turbo.json` already passes all build environment variables.
3. Add the **Production** environment variables listed in the table below (`DATABASE_URL` must be Neon's **pooled** `-pooler` string; `REALTIME_URL` is the Render URL from Step 2). Leave `SOAP_URL` unset.
4. Deploy and record the assigned Vercel production URL (for example `https://inventory-web.vercel.app`).

---

## 4. Resolve the circular dependency (`ALLOWED_ORIGINS` and `REALTIME_URL`)

Vercel and Render each need the other's URL:

- **Vercel** needs `REALTIME_URL` (the Render URL) to connect browsers and push `POST /events` updates, plus `ALLOWED_ORIGINS` (its own Vercel URL) for CORS and CSRF origin checks in `apps/web/src/proxy.ts`.
- **Render** needs `ALLOWED_ORIGINS` (the exact Vercel origin, e.g. `https://inventory-web.vercel.app`, with no trailing slash) so Socket.IO CORS and `allowRequest` accept browser connections from Vercel.

To break the cycle cleanly:

1. Deploy **Render** first (with a placeholder `ALLOWED_ORIGINS`) to get `https://<render-url>`.
2. Deploy **Vercel** with `REALTIME_URL=https://<render-url>` to get `https://<vercel-url>`.
3. Set `ALLOWED_ORIGINS=https://<vercel-url>` (comma-separated if you add a custom domain) in **both** Vercel and Render.
4. Redeploy **Render** (so `apps/realtime` reloads `ALLOWED_ORIGINS` at startup) and redeploy **Vercel** if `ALLOWED_ORIGINS` was added after the first build.

---

## 5. Environment variables by service

Values are never stored in Git; configure them in each platform's dashboard or in your local shell during migration/seeding.

| Variable | Neon CLI (local) | Render (`apps/realtime`) | Vercel (`apps/web`) | Notes |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Required (direct) | — | Required (pooled) | Direct URL for `db:deploy` / `db:seed`; `-pooler` URL for Vercel runtime |
| `SEED_ADMIN_PASSWORD` | Required for seed | — | — | Initial password for `admin@inventory.example` |
| `SEED_OPERATOR_PASSWORD` | Required for seed | — | — | Initial password for `operator@inventory.example` |
| `AUTH_SECRET` | — | — | Required | Auth.js JWT cookie encryption key (`trustHost: true` is enabled in `auth.ts`) |
| `REALTIME_URL` | — | — | Required | Public Render URL (e.g. `https://<render-url>`) |
| `REALTIME_INTERNAL_SECRET` | — | Required (`sync: false`) | Required | Must match between Render and Vercel |
| `ALLOWED_ORIGINS` | — | Required (`sync: false`) | Required | Exact Vercel origin(s), comma-separated, no trailing slash |
| `SUPPLIER_WEBHOOK_SECRET` | — | — | Required | HMAC-SHA256 secret for `POST /api/webhooks/supplier` |
| `SUPPLIER_WEBHOOK_SUPPLIER_ID` | — | — | Required | Supplier UUID created by seed (`0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a`) |
| `SUPPLIER_WEBHOOK_USER_EMAIL` | — | — | Required | Inactive webhook user email (`webhook@inventory.example`) |
| `GROQ_API_KEY` | — | — | Optional | Enables Qwen (Groq) for the smart search in /products and for the assistant. Without it, the search uses rules and the assistant answers 503. |
| `SOAP_URL` | — | — | Leave unset | Local-only SOAP service (`apps/soap`); see limits below |
| `PORT` | — | Set by Render | — | Injected automatically by Render |
| `NODE_VERSION` | — | `22` (`render.yaml`) | Project settings (22) | Matches Node.js 22 used in CI |

---

## 6. Post-deploy verification checklist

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

- **In-memory login rate limit:** [`login-attempts.ts`](../../apps/web/src/modules/auth/server/login-attempts.ts) stores the 5-attempts-per-minute counter in `globalThis` memory per server process. On Vercel serverless functions, separate or recycled instances do not share memory, so brute-force throttling applies per warm instance rather than globally across all regions/instances.
- **Render free tier sleep:** Free Render Web Services spin down after ~15 minutes of inactivity and take ~30–60 seconds on cold start. If `apps/realtime` is sleeping when a movement is saved, `notifyMovement` in `apps/web/src/lib/realtime.ts` times out after 5 seconds without failing the database write (it logs a warning); once Render wakes up, open browsers reconnect automatically.
- **SOAP and gRPC are local-only (ADR-0011):** `apps/soap` and `apps/grpc` are not deployed in the cloud. Leave `SOAP_URL` unset on Vercel: `apps/web/src/lib/exchange-rate.ts` falls back to `http://localhost:4003` with a 2-second timeout, catches the connection failure, logs a warning, and returns `null`, so product detail pages still load and show `"Not available right now"` instead of the EUR price.
