# Test evidence

[Jira IP-47](https://brunosapedro123.atlassian.net/browse/IP-47) · Tools: [ADR-0010](../adr/decision-log.md#adr-0010--pruebas-con-vitest-y-playwright-ci-en-github-actions-ip-27)

## How to run the tests

```bash
pnpm test               # Vitest: no database needed, also runs in CI
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm e2e                # Playwright: starts the web app if it is not running
```

The e2e tests use the seeded database of `.env`. Each run adds one delivery of 2 units to `SKU-001`.

## Results (2026-12-25, local)

| Command | Result |
| --- | --- |
| `pnpm test` | 140 passed: web 76, schemas 48, soap 10, grpc 6 |
| `pnpm e2e` | 5 passed, PostgreSQL 16 with the seed |

## What the tests prove

| Requirement | Test | Type |
| --- | --- | --- |
| Zod schemas (RF-04, MON-01) | `packages/schemas/tests/` | Unit |
| The stock is never negative: 409 and no movement (RF-03) | `apps/web/tests/unit/movement-service.test.ts` | Unit, product in memory |
| Webhook signature, 300-second limit, old signature (MON-07) | `apps/web/tests/unit/webhook-signature.test.ts` | Unit |
| Permission matrix by role (RF-02, MON-03) | `apps/web/tests/api-roles.test.ts` | Unit, simulated session |
| Errors without stack or SQL (RF-10, MON-06) | `apps/web/tests/errors.test.ts` | Unit |
| Private endpoints answer 401 without a session (MON-03) | `apps/web/tests/e2e/access.spec.ts` | E2E |
| The public catalog shows only public fields (ADR-0007) | `apps/web/tests/e2e/access.spec.ts` | E2E |
| A delivery adds stock once; changed body 401; other supplier 403 | `apps/web/tests/e2e/webhook.spec.ts` | E2E |

The negative stock test was checked by removing the rule from the code: the test failed.

## Pending

These e2e tests need the sign-in of IP-37, which does not exist yet:

- login and logout;
- ADMIN creates a product;
- OPERATOR gets 403 when creating a product;
- an OUT movement lowers the stock.
