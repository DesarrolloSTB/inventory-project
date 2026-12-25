# Inventory Management System

Modular monolith managed with **Turborepo** and **pnpm workspaces**.

## Structure

- `apps/web` — Next.js 16 modular monolith (`src/modules/{auth,products,categories,suppliers,movements,dashboard,ai}/`)
- `apps/realtime` — Socket.IO realtime service (IP-39)
- `apps/grpc` — gRPC pricing/stock service + `proto/` (IP-42)
- `apps/soap` — SOAP exchange-rate service + WSDL (IP-43)
- `packages/db` — Prisma 7 schema, `prisma.config.ts`, seed, and exported client (`@inventory/db`)
- `packages/schemas` — Shared Zod schemas (`@inventory/schemas`)
- `packages/ui` — Shared shadcn/ui components and `cn` helper (`@inventory/ui`)
- `packages/typescript-config` — Shared `tsconfig` presets (`@inventory/typescript-config`)
- `packages/eslint-config` — Shared ESLint flat configs (`@inventory/eslint-config`)

## Commands

```bash
cp .env.example .env   # then set your own values
pnpm install
pnpm db:up
pnpm db:migrate         # creates the five tables
pnpm db:seed            # demo data, only on an empty database
pnpm turbo run dev
pnpm turbo run lint typecheck test build
```
