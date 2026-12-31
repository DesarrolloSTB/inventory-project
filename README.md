# Inventory Management System

Web app to control products, categories, suppliers and stock movements, with two roles (ADMIN and OPERATOR).
Group project of Web Programming, seventh semester: Esteban Narváez, Bruno Sampedro and Luis Daniel Tumbaco.

- **Public URL (QA):** <https://inventory-project-qa.vercel.app/>
- **Status:** sign-in, roles, users, products, categories, suppliers, movements and the dashboard work with the database. The pending parts are in the [compliance matrix](docs/process/compliance-matrix.md).

## Stack

| Part | Technology |
| --- | --- |
| Web and API | Next.js 16 (App Router), React 19, strict TypeScript |
| Interface | Tailwind CSS, shadcn/ui, TanStack Query, Zustand, React Hook Form, Formik |
| Validation | Zod, the same schemas in the browser and on the server |
| Data | PostgreSQL 16, Prisma 7 |
| Communication | REST, GraphQL, WebSocket (Socket.IO), webhook, gRPC, SOAP |
| Quality | Vitest, Playwright, ESLint, GitHub Actions |
| Monorepo | Turborepo and pnpm workspaces |

## Run it locally

You need Node.js 22, pnpm 12 (`corepack enable`) and Docker.

```bash
git clone https://github.com/DesarrolloSTB/inventory-project.git
cd inventory-project
git switch dev
cp .env.example .env    # the values work locally; change the "change-me" ones
pnpm install
pnpm db:up              # PostgreSQL in Docker, port 5432
pnpm db:migrate         # creates the five tables
pnpm db:seed            # demo data, only on an empty database
pnpm dev                # web and services
```

- **Port 5432 is in use:** set `DB_PORT` in `.env` and write the same port in `DATABASE_URL`.
- **Podman instead of Docker (Fedora):** run `podman compose up -d db` instead of `pnpm db:up`.

| Service | Address |
| --- | --- |
| Web | <http://localhost:3000> |
| Health check | <http://localhost:3000/api/health> |
| GraphiQL (development only) | <http://localhost:3000/api/graphql> |
| WebSocket, health check | <http://localhost:4001/health> |
| SOAP, WSDL | <http://localhost:4003/exchange?wsdl> |
| gRPC pricing service | `localhost:50051` |

### Services in Docker

Docker Compose can run the services instead of `pnpm dev`. Each service container installs its own Linux dependencies inside container volumes without modifying the host `node_modules`, and `realtime` reads `.env` if present. The web app always runs with pnpm (run `pnpm install` first).

```bash
docker compose --profile services up -d
pnpm --filter @inventory/web dev
```

On Fedora, SELinux blocks the project folder inside the containers. Use `pnpm dev` there.

### Demo users

| User | Role | Password |
| --- | --- | --- |
| `admin@inventory.example` | ADMIN | `SEED_ADMIN_PASSWORD` of your `.env` |
| `operator@inventory.example` | OPERATOR | `SEED_OPERATOR_PASSWORD` of your `.env` |

The seed creates them. Sign in at <http://localhost:3000/login>. An ADMIN can create more users in `/users`.

### Try the communication demos

```bash
pnpm webhook:send SKU-001 10   # signed delivery of the supplier: the stock goes up
pnpm grpc:client               # asks the prices to the gRPC service
```

WebSocket: sign in with two browsers, leave one in `/dashboard` and register an OUT of 2 units of `SKU-004` in the other. The first one shows a low stock alert ([contract](docs/api-contracts/websocket-events.md)). It needs `REALTIME_INTERNAL_SECRET` in `.env`; copy the line from `.env.example` if your file is older.

## Checks

```bash
pnpm turbo run lint typecheck test build   # the same as CI

# Tests in the browser, with the seeded database running. Install the browser only the first time.
pnpm --filter @inventory/web exec playwright install chromium
pnpm e2e
```

## Structure

| Folder | Content |
| --- | --- |
| `apps/web` | Next.js app. One folder per domain in `src/modules/` |
| `apps/realtime` | WebSocket service: live stock and low stock alerts |
| `apps/grpc` | gRPC pricing service and stock client |
| `apps/soap` | SOAP exchange rate service |
| `packages/db` | Prisma schema, migrations, seed and client |
| `packages/schemas` | Shared Zod schemas |
| `packages/ui` | Shared shadcn/ui components |
| `packages/*-config` | Shared TypeScript and ESLint settings |

## Documentation

- [Technical report](docs/report/technical-report.md) and [compliance matrix](docs/process/compliance-matrix.md)
- [Requirements](docs/requirements/requirements.md)
- [Architecture](docs/architecture/architecture.md), [data model](docs/architecture/data-model.md) and [rendering map](docs/architecture/rendering-map.md)
- [Decisions (ADR)](docs/adr/decision-log.md)
- [API contracts](docs/api-contracts/README.md)
- [UI/UX](docs/design/ui-ux.md) and [accessibility](docs/design/accessibility-checklist.md)
- [OWASP matrix](docs/security/owasp-matrix.md) and [vulnerability review](docs/security/vulnerability-review.md)
- [Test evidence](docs/testing/test-evidence.md)
- [Git workflow](docs/process/git-workflow.md) and [Definition of Done](docs/process/definition-of-done.md)
- [Deployment guide](docs/process/deployment.md)
- [Demo script](docs/process/demo-script.md)
