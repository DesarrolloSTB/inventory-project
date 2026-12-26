# Test evidence

[Jira IP-47](https://brunosapedro123.atlassian.net/browse/IP-47) · Tools: [ADR-0010](../adr/decision-log.md#adr-0010--pruebas-con-vitest-y-playwright-ci-en-github-actions-ip-27)

## How to run the tests

```bash
pnpm test               # Vitest: no database needed, also runs in CI
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm --filter @inventory/web exec playwright install chromium   # only the first time
pnpm e2e                # Playwright: starts the web app and the realtime service if they are not running
```

The e2e tests use the seeded database of `.env`. Each run adds one delivery of 2 units to `SKU-001`. It also adds an OUT and an IN of the same quantity to `SKU-003`, `SKU-004` and `SKU-010`, so their stock does not change.

## Results (2026-12-25, local)

| Command | Result |
| --- | --- |
| `pnpm test` | 188 passed: web 105, schemas 56, realtime 11, soap 10, grpc 6 |
| `pnpm e2e` | 31 passed, PostgreSQL 16 with the seed |

## What the tests prove

| Requirement | Test | Type |
| --- | --- | --- |
| Zod schemas (RF-04, MON-01) | `packages/schemas/tests/` | Unit |
| The stock is never negative: 409 and no movement (RF-03) | `apps/web/tests/unit/movement-service.test.ts` | Unit, product in memory |
| Webhook signature, 300-second limit, old signature (MON-07) | `apps/web/tests/unit/webhook-signature.test.ts` | Unit |
| Permission matrix by role (RF-02, MON-03) | `apps/web/tests/api-roles.test.ts` | Unit, simulated session |
| Sign-in: general message, 6th attempt blocked (RF-01, MON-02) | `apps/web/tests/unit/login.test.ts` | Unit |
| 401 and 403 with the current role of the database (RF-02, MON-03) | `apps/web/tests/unit/authz.test.ts` | Unit |
| Private pages go to the login; writes from another origin answer 403 (MON-07) | `apps/web/tests/unit/proxy.test.ts` | Unit |
| Sign-in, sign-out and permissions of each role (RF-01, RF-02) | `apps/web/tests/e2e/auth.spec.ts` | E2E |
| ADMIN creates a supplier and a product, then searches, edits and deletes the product (RF-03, RF-04, RF-05) | `apps/web/tests/e2e/inventory.spec.ts` | E2E |
| An OUT movement lowers the stock and the dashboard value; a larger one is rejected (RF-03, RF-06) | `apps/web/tests/e2e/inventory.spec.ts` | E2E |
| GraphQL: both roles read, only ADMIN changes the minimum stock (RF-02) | `apps/web/tests/e2e/inventory.spec.ts` | E2E |
| Errors without stack or SQL (RF-10, MON-06) | `apps/web/tests/errors.test.ts` | Unit |
| Create, edit and delete categories and suppliers; 409 with products; OPERATOR has no actions (RF-02, RF-03) | `apps/web/tests/e2e/crud.spec.ts` | E2E |
| Movements appear in the history and change the stock; an OUT larger than the stock changes nothing (RF-03) | `apps/web/tests/e2e/crud.spec.ts` | E2E |
| Rendering: `/about` keeps its time, `/dashboard` changes it, a product change updates `/catalog`, `/catalog-static` loads the data in the browser (ADR-0007) | `apps/web/tests/e2e/rendering.spec.ts` | E2E |
| `/about`, `/catalog` and `/catalog-static` are public; the badge shows strategy and time | `apps/web/tests/rendering.test.tsx` | Unit |
| Security headers, CORS, session cookie, SQL in the search and no password hash (MON-01, MON-02, MON-04, MON-05, MON-07) | `apps/web/tests/e2e/security.spec.ts` | E2E |
| The smart search fills the filters, with the rules and with simulated answers of the model (Unit 5) | `apps/web/tests/unit/ai-search.test.ts`, `apps/web/tests/e2e/ai-search.spec.ts` | Unit, E2E |
| Private endpoints answer 401 without a session (MON-03) | `apps/web/tests/e2e/access.spec.ts` | E2E |
| The public catalog shows only public fields (ADR-0007) | `apps/web/tests/e2e/access.spec.ts` | E2E |
| An OUT in one browser shows the low stock alert in another one and refreshes its dashboard (RF-06, RF-07) | `apps/web/tests/e2e/realtime.spec.ts` | E2E, two browsers |
| `stock.low` is sent only when the stock crosses the minimum; a failure of the service does not affect the movement (RF-07) | `apps/web/tests/unit/realtime.test.ts` | Unit |
| The realtime service needs the secret, a valid token and an allowed origin (MON-07) | `apps/realtime/tests/server.test.ts` | Unit, real sockets |
| A delivery adds stock once; changed body 401; other supplier 403 | `apps/web/tests/e2e/webhook.spec.ts` | E2E |

The negative stock test was checked by removing the rule from the code: the test failed.
