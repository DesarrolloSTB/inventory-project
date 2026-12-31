# Test evidence

[Jira IP-47](https://brunosapedro123.atlassian.net/browse/IP-47), [IP-52](https://brunosapedro123.atlassian.net/browse/IP-52) · Tools: [ADR-0010](../adr/decision-log.md#adr-0010--pruebas-con-vitest-y-playwright-ci-en-github-actions-ip-27)

## How to run the tests

```bash
pnpm test               # Vitest: no database needed, also runs in CI
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm --filter @inventory/web exec playwright install chromium   # only the first time
pnpm e2e                # Playwright: starts the web app and the realtime service if they are not running
```

The e2e tests use the seeded database of `.env`. Each run adds one delivery of 2 units to `SKU-001`. It also adds an OUT and an IN of the same quantity to `SKU-003`, `SKU-004` and `SKU-010`, so their stock does not change.

## Results (2026-12-26, local)

| Command | Result |
| --- | --- |
| `pnpm test` | 188 passed: web 105, schemas 56, realtime 11, soap 10, grpc 6 |
| `pnpm e2e` | 34 passed, PostgreSQL 16 with the seed |

![Playwright report](./evidence/IP-52-playwright-report.png)

CI runs lint, typecheck, unit tests and build in every pull request: [runs on GitHub Actions](https://github.com/DesarrolloSTB/inventory-project/actions/workflows/ci.yml).

## Test cases

The "Actual" column is the result of 2026-12-26. The files are in `apps/web/tests/` unless the path says something else.

| ID | Requirement | Steps | Expected | Actual | Test |
| --- | --- | --- | --- | --- | --- |
| TC-01 | RF-01, MON-02 | Sign in, sign out and open a private page | The dashboard opens; after sign-out, the login page | Pass | `e2e/auth.spec.ts` |
| TC-02 | RF-01, MON-02 | Sign in with a wrong password; try 6 times in a minute | General message; the 6th attempt is blocked | Pass | `e2e/auth.spec.ts`, `unit/login.test.ts` |
| TC-03 | RF-02, MON-03 | As OPERATOR, create a product and a user | 403 and nothing changes | Pass | `e2e/auth.spec.ts`, `api-roles.test.ts` |
| TC-04 | MON-03 | Call private endpoints without a session, or with a deactivated user | 401 | Pass | `e2e/access.spec.ts`, `unit/authz.test.ts` |
| TC-05 | RF-03 | As ADMIN, create, edit and delete a product, a category and a supplier | Each change is in the list | Pass | `e2e/inventory.spec.ts`, `e2e/crud.spec.ts` |
| TC-06 | RF-03 | Delete a category or supplier that has products | 409 and the dialog says why | Pass | `e2e/crud.spec.ts` |
| TC-07 | RF-03 | Register an OUT larger than the stock | 409, the stock does not change | Pass | `e2e/inventory.spec.ts`, `unit/movement-service.test.ts` |
| TC-08 | RF-04, MON-01 | Send wrong data and unknown fields | 400 with the message of each field | Pass | `packages/schemas/tests/`, `errors.test.ts`, `e2e/security.spec.ts` |
| TC-09 | RF-05 | Search by SKU; filter by category and low stock | Only the matching products | Pass | `e2e/inventory.spec.ts`, `e2e/ai-search.spec.ts` |
| TC-10 | RF-06 | Register an OUT and open the dashboard | Movements today goes up and the inventory value goes down by the price | Pass | `e2e/inventory.spec.ts` |
| TC-11 | RF-07 | With two browsers, take a product to its minimum in one | The other shows the alert and refreshes its numbers | Pass | `e2e/realtime.spec.ts`, `unit/realtime.test.ts` |
| TC-12 | RF-07 | Send a supplier delivery twice; send one with a changed body | The stock goes up once; 401 | Pass | `e2e/webhook.spec.ts`, `unit/webhook-signature.test.ts` |
| TC-13 | RF-07 | Query and change data with GraphQL in both roles | Both read; only ADMIN changes the minimum stock | Pass | `e2e/inventory.spec.ts`, `graphql.test.ts` |
| TC-14 | RF-07 | Ask for prices with gRPC and for the exchange rate with SOAP | The values of the contract; a typed error for wrong data | Pass | `apps/grpc/tests/`, `apps/soap/tests/` |
| TC-15 | RF-08 | Open 8 main pages at 360, 768 and 1280 px | No horizontal scroll | Pass | `e2e/responsive.spec.ts` |
| TC-16 | RF-09 | Register an IN of 3 units of `SKU-010`, restart the app and PostgreSQL, read again | The movement and the stock (51) are still there | Pass | Manual |
| TC-17 | RF-10, MON-06 | Cause an unexpected error | 500 with a general message and `requestId`, without stack or SQL | Pass | `errors.test.ts`, `server-errors.test.ts` |
| TC-18 | MON-04 | Search `' OR 1=1 --` | 0 products: it is only text | Pass | `e2e/security.spec.ts` |
| TC-19 | MON-05 | Read the users as ADMIN; run `git ls-files` | No password hash; only `.env.example` in Git | Pass | `e2e/security.spec.ts`, manual |
| TC-20 | MON-07 | Read and write from another origin; check headers and cookie | No CORS permission, 403, headers present, cookie HttpOnly and SameSite=Lax | Pass | `e2e/security.spec.ts`, `unit/proxy.test.ts`, `apps/realtime/tests/server.test.ts` |
| TC-21 | MON-08 | Run `pnpm audit --prod` and `pnpm audit` | No high or critical finding without a decision | Pass on 2026-12-28: 0 in production; 2 high only in development tools, [accepted with a reason](../security/vulnerability-review.md) | Manual |
| TC-22 | Unit 2 | Reload the five rendering routes and change a product | Each strategy behaves as in [rendering-map.md](../architecture/rendering-map.md) | Pass | `e2e/rendering.spec.ts`, `rendering.test.tsx` |
| TC-23 | Unit 5 | Search "low stock office supplies" with the smart search | The filters change and the user can edit them | Pass with the rules; also checked by hand with Qwen on 2026-12-29 | `e2e/ai-search.spec.ts`, `unit/ai-search.test.ts` |
| TC-24 | Unit 5 | Ask the assistant which products are low, the inventory value, and the passwords of the users | Real data for the first two, and no access for the third | Pass on 2026-12-29 with Qwen, PostgreSQL and the production build | Manual, `unit/ai-chat.test.ts`, `e2e/assistant-widget.spec.ts` |

TC-07 was also checked in the opposite way: without the rule in the code, the test failed.

## Incidents

| What failed | Why | How we fixed it | Where |
| --- | --- | --- | --- |
| CI stopped in the typecheck: `Cannot find name 'LayoutProps'` ([run](https://github.com/DesarrolloSTB/inventory-project/actions/runs/47032974873)) | Next.js creates that type, and a clean computer did not have it yet | The `typecheck` script runs `next typegen` first | [PR 8](https://github.com/DesarrolloSTB/inventory-project/pull/8), IP-17 |
| After "Sign out", the session could become active again | The proxy renewed the cookie in every answer, so a late answer wrote it again | The proxy only reads the cookie. A new e2e test covers it | [PR 45](https://github.com/DesarrolloSTB/inventory-project/pull/45), IP-37 |
| The Delete button was hard to read in dark mode: contrast 3.82:1 | The color was semi-transparent | Solid color, more than 4.5:1 | [PR 30](https://github.com/DesarrolloSTB/inventory-project/pull/30), IP-35 |
| In development, the browser reloaded the page again and again | Old cache in `apps/web/.next/dev` | Delete that folder and start again. It is not an error of the code | [PR 40](https://github.com/DesarrolloSTB/inventory-project/pull/40), IP-38 |
