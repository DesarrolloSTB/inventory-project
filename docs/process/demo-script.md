# Demo script

[Jira IP-53](https://brunosapedro123.atlassian.net/browse/IP-53) · About 12 minutes

## Before the demo

```bash
pnpm install
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev
```

1. Open <http://localhost:3000/api/health> and <http://localhost:4001/health>. Both must answer.
2. Open two browsers (or one normal and one private window) at <http://localhost:3000/login>.
3. Have the passwords of the demo users ready. They are in your `.env`; do not show that file.
4. Open every page once. In development, the first visit is slow.

The numbers below are the ones of a new seed. If someone already used the database, look at the stock first.

## Steps

| # | Min | Do | Say |
| --- | --- | --- | --- |
| 1 | 1 | Browser A: sign in as ADMIN | The session is an HttpOnly cookie and the password is saved with bcrypt |
| 2 | 1 | `/dashboard` | Four indicators calculated in PostgreSQL in each request (SSR) |
| 3 | 2 | `/products`: create a product, edit it, search it and delete it | The form and the API use the same Zod schema |
| 4 | 1 | Smart search: "low stock office supplies" | The text becomes filters, and the user can change them |
| 5 | 1 | Browser B: sign in as OPERATOR. Leave browser A in `/dashboard` | Two roles, and each one sees different actions |
| 6 | 1 | Browser B: `/movements/new`, OUT of 2 units of `SKU-004` | Browser A shows the alert and its numbers change without a reload (WebSocket) |
| 7 | 1 | Browser B: OUT of 500 units of `SKU-004` | 409: the check is inside the SQL `UPDATE`, so the stock is never negative |
| 8 | 1 | `/about`, `/catalog` and `/catalog-static`: look at the badge and reload | SSG, ISR and Jamstack. `/dashboard` is SSR and `/products` is CSR |
| 9 | 1 | Browser A: GraphiQL at `/api/graphql`, with the query below | GraphQL asks only for the fields that it needs |
| 10 | 1 | Terminal: `pnpm grpc:client`. Then open a product and look at its price in euros | gRPC asks for prices; the euro price uses the SOAP exchange rate |
| 11 | 1 | Terminal: `pnpm webhook:send SKU-001 10` | The supplier signs the delivery with HMAC and the stock goes up by 10 |
| 12 | 1 | Browser B: open `/users`, then the console and the code below | The page is blocked, and the server answers 403 even without the button |

Query of step 9:

```graphql
{ inventorySummary { activeProducts inventoryValue lowStockProducts } }
```

Code of step 12:

```js
fetch("/api/products", { method: "POST", body: "{}" }).then((r) => console.log(r.status)) // 403
```

## If something fails

| Problem | Plan B |
| --- | --- |
| No internet or the public URL does not answer | Run the demo on localhost with the commands above. Nothing needs internet |
| The realtime service is down | The movement is saved anyway; reload the dashboard |
| The browser reloads again and again | Stop `pnpm dev`, delete `apps/web/.next/dev` and start it again |
| Port 5432 is in use | Set `DB_PORT` in `.env` and write the same port in `DATABASE_URL` |

## Questions for the defense

Each person explains at least one part that they did not write.

| Question | Where to look |
| --- | --- |
| Why a modular monolith and not microservices? | [ADR-0012](../adr/ADR-0012-modular-monolith-turborepo.md) |
| What happens if two people sell the last unit at the same time? | [Technical report, data model](../report/technical-report.md) |
| How are SSR, SSG, ISR, CSR and Jamstack different? | [rendering-map.md](../architecture/rendering-map.md) |
| When would you use REST, GraphQL, gRPC, SOAP, WebSocket or a webhook? | [ADR-0008](../adr/ADR-0008-communication-mechanisms.md) |
| Why React Hook Form and Formik? | [forms-comparison.md](../design/forms-comparison.md) |
| How do you stop CSRF and SQL injection? | [owasp-matrix.md](../security/owasp-matrix.md) |
| How do you know that it works? | [test-evidence.md](../testing/test-evidence.md) |

## Rehearsal

Pending: one rehearsal with a clock, with the three members.
