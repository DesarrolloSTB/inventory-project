# Technical report

Jira: [IP-51](https://brunosapedro123.atlassian.net/browse/IP-51) · State of `dev` on 2026-12-28

Authors: Esteban Narváez, Bruno Sampedro and Luis Daniel Tumbaco.

This version describes only what exists in the code. The section [Pending work](#9-pending-work) lists what is missing; we update it before the delivery.

## 1. Problem

A small business that controls its stock in notebooks or spreadsheets has three problems: nobody knows the real stock, two people can sell the same last unit, and nobody can see who changed a number.

The system keeps one record of products and stock. The stock changes only with movements (IN or OUT), each movement saves its author and date, and the database never accepts a negative stock.

## 2. Requirements

There are ten functional requirements (RF-01 to RF-10) with acceptance criteria in [requirements.md](../requirements/requirements.md), and eight security controls (MON-01 to MON-08) in the [OWASP matrix](../security/owasp-matrix.md).

| Role | Can do |
| --- | --- |
| ADMIN | Everything, including products, categories, suppliers and users |
| OPERATOR | Read everything and register movements |
| Visitor | Read the public catalog |

The state of each requirement is in the [compliance matrix](../process/compliance-matrix.md).

## 3. Architecture

The web app is a **modular monolith**: one Next.js app with one folder per domain (`products`, `suppliers`, `movements`, `dashboard`...). A module uses another one only through its public `index.ts`, and ESLint rejects any other import. The gRPC, SOAP and WebSocket services are separate processes, because each one needs its own server.

```mermaid
flowchart LR
  browser[Browser] -->|REST, GraphQL| web[apps/web<br/>Next.js]
  supplier[Supplier] -->|Signed webhook| web
  web --> db[(PostgreSQL)]
  web -->|SOAP| soap[apps/soap]
  web -->|Events after a movement| realtime[apps/realtime]
  realtime <-->|WebSocket| browser
  stock[Stock client] -->|gRPC| pricing[Pricing service<br/>apps/grpc]
```

Why a monolith: we are three people and one database. One app is simpler to deploy and to explain, and the modules keep the code in order ([ADR-0012](../adr/ADR-0012-modular-monolith-turborepo.md)). The C4 diagrams are in [architecture.md](../architecture/architecture.md).

### Rendering

Each strategy has one route, so the difference is easy to show ([ADR-0007](../adr/ADR-0007-rendering-strategies.md)).

| Strategy | Route | State |
| --- | --- | --- |
| SSR | `/dashboard` | Done, needs the sign-in to show data |
| CSR | `/products` | Done |
| SSG | `/about` | Done |
| ISR | `/catalog` | Done |
| Jamstack | `/catalog-static` | Done |

### Communication

| Mechanism | Use | State |
| --- | --- | --- |
| REST | Products, categories, suppliers, movements and public catalog | Done |
| GraphQL | `inventorySummary` query and `updateMinStock` mutation | Done |
| Webhook | The supplier confirms a delivery and the stock goes up | Done |
| gRPC | The stock client asks prices to the pricing service | Done |
| SOAP | Exchange rate, to show the price in euros | Done |
| WebSocket | Live stock and low stock alerts | Done |

The contracts are in [docs/api-contracts](../api-contracts/README.md).

## 4. Data model

Five tables: `User`, `Category`, `Supplier`, `Product` and `Movement`. A product has one category and one supplier. A movement belongs to one product and one user. Details in [data-model.md](../architecture/data-model.md).

The most important rule is the stock of an OUT movement. The check and the change are in the same SQL `UPDATE`, inside a transaction that also saves the movement:

```ts
tx.product.updateMany({
  where: { id: productId, active: true, stock: { gte: quantity } },
  data: { stock: { decrement: quantity } },
});
```

If two people sell the last unit at the same time, the database runs one `UPDATE` after the other. The second one finds no row and the API answers 409. The database also has a `CHECK (stock >= 0)` as a last barrier.

## 5. Technologies

| Technology | Why |
| --- | --- |
| Next.js 16 and React 19 | Pages and API in one project, with all the rendering strategies |
| PostgreSQL 16 and Prisma 7 | Relations and transactions; typed queries and versioned migrations |
| Zod | One schema validates the form and the API |
| TanStack Query | Loading, error and refresh of server data |
| Zustand | Filters of the product list, shared by three components |
| React Hook Form | Product and movement forms |
| Formik | Supplier form, to [compare it with React Hook Form](../design/forms-comparison.md) |
| Claude API | Smart search: a phrase becomes product filters. Without a key, [simple rules](../design/ai-interface.md) do the work |
| Tailwind CSS and shadcn/ui | Our own design tokens. [Compared with Chakra UI and Material UI](../design/ui-libraries-evaluation.md) |
| Turborepo and pnpm | Several apps and packages in one repository |

## 6. Decisions

| Decision | Reason | ADR |
| --- | --- | --- |
| App Router | The course asks for all the rendering strategies | [0002](../adr/decision-log.md) |
| PostgreSQL and Prisma | The data is relational and the stock needs transactions | [0003](../adr/ADR-0003-postgresql-prisma.md) |
| Auth.js with two roles | Roles are checked on the server, not only in the buttons | [0004](../adr/ADR-0004-authentication-and-roles.md) |
| TanStack Query and Zustand | Server data and interface state are different things | [0005](../adr/ADR-0005-server-and-client-state.md) |
| React Hook Form and Zod | Fewer renders and the same rules on both sides | [0006](../adr/ADR-0006-forms.md) |
| One route for each rendering strategy | Easy to show and compare | [0007](../adr/ADR-0007-rendering-strategies.md) |
| One real case for each communication mechanism | No mechanism repeats the work of another | [0008](../adr/ADR-0008-communication-mechanisms.md) |
| shadcn/ui, with Chakra UI and Material UI only in `/lab` | One design system in the app | [0009](../adr/ADR-0009-design-system.md) |
| Vitest and Playwright | Fast unit tests and tests of the running app | [0010](../adr/decision-log.md) |
| Vercel and Neon, with Docker as plan B | Free hosting for the demo | [0011](../adr/decision-log.md) |
| Modular monolith with Turborepo | Order without the cost of many services | [0012](../adr/ADR-0012-modular-monolith-turborepo.md) |

## 7. Security

- Every endpoint validates its input with Zod, and the body cannot have unknown fields.
- Every private endpoint calls `requireRole`. It reads the role from the database in every request, so a change of role or a deactivation works at once.
- The sign-in uses bcrypt, gives the same message for any wrong data and blocks an email for the rest of the minute after 5 attempts. The session is an HttpOnly cookie, and writes from another origin are rejected. Only the sites of `ALLOWED_ORIGINS` can read the API from another site (CORS).
- The queries are parameterized (Prisma), also the two SQL queries of the dashboard.
- An unexpected error answers a general message and a `requestId`. The detail stays in the server log.
- `pnpm audit` finds nothing in the production dependencies. It finds 2 high advisories in the Prisma command line, a development tool. We accepted them and the reason is in the [vulnerability review](../security/vulnerability-review.md).
- The webhook checks an HMAC-SHA256 signature and a time limit of 5 minutes. A repeated event does not add stock twice.

## 8. Tests

CI runs lint, typecheck, unit tests and build in every pull request. The e2e tests run on our computers with the seeded database. The results are in [test-evidence.md](../testing/test-evidence.md).

## 9. Pending work

| Work | Task |
| --- | --- |
| Manual check of the smart search with a real API key | IP-49 |
| Deployment and public URL | IP-50 |
| Presentation and rehearsal of the [demo](../process/demo-script.md) | IP-53 |

## 10. Conclusions

These are our conclusions so far. We review them when the pending work is finished.

1. **The database protects the stock.** The check is inside the `UPDATE`, so it also works when two requests arrive together. A check only in the browser or before the `UPDATE` would fail.
2. **Sharing the Zod schemas saved work.** The form, the REST API, GraphQL and the webhook use the same rules.
3. **Writing the contracts first let us work in parallel.** The screens were built with sample data in the format of `openapi.yaml` before the API existed.
4. **The sign-in should have been done earlier.** Many tasks depended on it and had to wait to be closed.
5. **REST is enough for most of the app.** GraphQL, gRPC and SOAP are useful in specific cases, but each one adds a contract and more code to maintain.
