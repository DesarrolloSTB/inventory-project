# ADR-0012 — Modular monolith in a Turborepo monorepo

[Jira IP-56](https://brunosapedro123.atlassian.net/browse/IP-56) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13697025)

Supersedes [ADR-0001](./decision-log.md#adr-0001--una-app-nextjs--módulos-independientes-en-services-ip-18).
Restructure task: IP-57. Path mapping for all tasks: IP-2 (and the other sprint epics).

## Status

ACCEPTED — supersedes ADR-0001.

## Context

ADR-0001 chose one Next.js app plus loose `services/` folders and explicitly rejected a monorepo. The team now standardizes on a **modular monolith managed with Turborepo**: one deployable web app whose business domains are isolated modules, plus the independent runtime services (WebSocket, gRPC, SOAP) and shared packages, all built, linted, tested, and cached through `turbo`.

The previous layout had three weaknesses:

- Shared Zod schemas, the Prisma client, and UI tokens lived inside the Next.js app or were duplicated. The Route Handlers, GraphQL, webhook, forms, and services needed the same contracts.
- Domain boundaries were only directory conventions. Nothing prevented one feature from importing another feature's private files.
- Each task path assumed a single root app (`src/...`, `services/*`, `proto/`, `prisma/`), which would not survive the independent WebSocket, gRPC, and SOAP modules without a shared workspace.

The course assignment still requires real independent demonstrations for WebSocket (persistent process), gRPC, and SOAP, so those remain separate runnable apps. Everything else stays in one deployable Next.js application.

## Decision

Adopt a modular monolith managed with **Turborepo** and pnpm workspaces. The web application is one Next.js 16 app with isolated business modules; runtime services and shared packages live in the same repository.

```text
apps/
  web/        Next.js 16 — the modular monolith (UI, REST, GraphQL, webhook)
    src/modules/{auth,products,categories,suppliers,movements,dashboard,ai}/
      index.ts      public API of the module (the only allowed import)
      server/       services and Prisma access
      ui/           components and TanStack Query hooks
  realtime/   Socket.IO service (IP-39)
  grpc/       pricing-server + stock-client + proto (IP-42)
  soap/       exchange-rate SOAP service + WSDL (IP-43)
packages/
  db/         Prisma 7 schema, migrations, seed, client (IP-36)
  schemas/    Zod schemas shared by forms, Route Handlers, GraphQL, webhook (IP-31)
  ui/         shadcn/ui components and design tokens (IP-29)
  typescript-config/, eslint-config/  shared configs
```

Rules:

- A module imports another module only through its `index.ts`. ESLint `no-restricted-imports` blocks deep imports matching `@/modules/*/*`.
- `apps/*` never import each other; shared code lives in `packages/*`.
- Every task runs through `turbo run <task>`. Root `package.json` only exposes Turbo scripts; no root script bypasses Turbo.
- `packages/db` owns the Prisma 7 schema, `prisma.config.ts`, migrations, seed, and exported client.
- `packages/schemas` is the single source of truth for Zod validation shared by client forms, Route Handlers, GraphQL, and webhook.
- `packages/ui` owns shadcn/ui components, design tokens, and `cn`.
- `apps/web/src/modules/<domain>` owns its `server/` and `ui/` internals; the rest of the app imports only `@/modules/<domain>`.

This ADR changes repository structure and ownership only. Rendering strategies (ADR-0007), the data model, API contracts, security controls, and communication mechanisms (ADR-0008) remain valid; their locations move to `apps/*` and `packages/*` as listed in IP-57 and the IP-2 path mapping.

## Alternatives

- **Single Next.js app with `services/` folders (ADR-0001)**: simplest setup, but shares nothing reliably between the web app and runtime services, has no enforced domain boundaries, and was already causing duplicated schemas and paths in tasks. Rejected.
- **Microservices**: each domain deployed and versioned independently. Too much operational overhead for a three-person course project, and it conflicts with the requirement to demonstrate a modular monolith. Only WebSocket, gRPC, and SOAP remain independent apps because they need separate runtimes. Rejected.
- **Nx**: strong monorepo tooling, but heavier configuration and concepts for a small Next.js + three Node services workspace. Turborepo gives task pipelines, caching, and filtering with minimal configuration and plays well with pnpm workspaces and Next.js. Rejected.

## Consequences

- Domain boundaries are enforceable: the `index.ts` public API plus ESLint `no-restricted-imports` fail lint on deep imports such as `@/modules/products/server/service`.
- Shared contracts, Prisma access, UI components, and configs have one home, so tasks IP-29 through IP-54 consume them instead of duplicating code in `services/` or the root app.
- `turbo run` caches and orders `build`, `lint`, `typecheck`, `test`, `dev`, and `db:generate`; a second build should show cache hits.
- Tasks written before this ADR used the old single-app paths. They are read through the path mapping in IP-2 and standardized during IP-57 (`apps/web/src/auth.ts`, `apps/web/src/lib/errors.ts`, `packages/db`, `packages/schemas`, `packages/ui`, `apps/realtime`, `apps/grpc`, `apps/soap`).
- The initial restructure is IP-57, which depends on IP-55 and this ADR and is a blocker for all Sprint 2 work.
- CI and Docker Compose must call the new paths (`pnpm turbo run lint typecheck test build`; services under `apps/*`), and the bundled Turborepo and Next.js 16 docs must be read before changing configuration.
