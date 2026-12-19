# ADR-0006: React Hook Form + Zod as the main form stack, Formik as comparison

| Field | Value |
| --- | --- |
| Status | Proposed |
| Date | 2026-12-03 |
| Jira | [IP-23](https://brunosapedro123.atlassian.net/browse/IP-23) (epic IP-6) |
| Owner | Architect |
| Course requirement | Unit 1: 2 forms with React Hook Form, 1 form with Formik and a practical comparison; MON-01: validate on the server |
| Confluence | *4. Decisions (ADR) > 4.6 ADR-0006 — Forms* |
| Related | ADR-0005 (TanStack Query mutations), IP-31 (RHF forms), IP-32 (Formik form + comparison), IP-38 (Route Handlers) |

## Context

The course asks for:

- **2 forms** built with **React Hook Form** (RHF).
- **1 form** built with **Formik**.
- A **practical comparison** of both libraries.
- **MON-01:** data must be validated on the server too, not only in the browser.

If the client and the server each write their own rules, they drift apart: a value accepted in
the form can be rejected by the API (or the opposite), and the same rule is written twice.

## Decision

### Which library for which form

| Form | Library | Fields | Where |
| --- | --- | --- | --- |
| Product (create / edit) | RHF + `zodResolver` | name, SKU, category, supplier, price, stock, minStock | `src/features/products/product-form.tsx` (IP-31) |
| Stock movement | RHF + `zodResolver` | product, type IN/OUT, quantity, reason | `src/features/movements/movement-form.tsx` (IP-31) |
| Supplier (create / edit) | Formik | name, contact, email, phone | `src/features/suppliers/supplier-form.tsx` (IP-32) |

### One set of rules: Zod schemas

- The schemas live in `src/lib/schemas/` (`product.ts`, `movement.ts`, `supplier.ts`) and export
  both the schema and its type (`z.infer<typeof productSchema>`).
- **Client:** RHF uses them with `zodResolver(productSchema)`. Formik uses the same Zod schema
  through a small `validate` function (`schema.safeParse(values)` mapped to Formik errors), so no
  second library like Yup is added.
- **Server (MON-01):** the Route Handlers (`src/app/api/**/route.ts`, IP-38) call
  `schema.safeParse(body)` before touching the database. Invalid data answers **400** with the
  field errors; business conflicts (duplicate SKU, stock below zero) answer **409**.
- The form shows server errors next to the field (`setError` in RHF, `setErrors` in Formik).

### Shared behavior in every form

- Error message next to each field, linked with `aria-describedby`; labels on every input.
- Submit button disabled while sending; toast when the request ends.
- The submit calls a TanStack Query mutation (ADR-0005), which invalidates the related lists.
- Each schema has a Vitest test with valid and invalid examples.

### The comparison

IP-32 writes `docs/design/forms-comparison.md` after both forms exist, with one short table:
lines of code, re-renders while typing, validation setup, error handling, TypeScript support and
learning curve. It is based on our own forms, not on general opinions.

## Alternatives considered

| Alternative | Why we did not choose it |
| --- | --- |
| Formik for every form | More re-renders (controlled inputs), less active maintenance; the course asks for 2 RHF forms |
| RHF for every form | The course asks for 1 Formik form to compare |
| Yup instead of Zod | Zod gives TypeScript types from the schema and is easy to reuse in Route Handlers |
| Separate rules on client and server | Rules drift apart and are written twice; breaks MON-01 in practice |
| Server Actions with `useActionState` only | Fine for simple forms, but the course asks for RHF and Formik by name |

## Consequences

- Positive: one definition of the rules for client and server; a change in a schema applies to both.
- Positive: types come from the schemas, so the form values and the API body always match.
- Positive: the comparison is real, because two libraries solve the same kind of form.
- Negative: Formik needs a small adapter to use Zod; it is written once in `src/lib/forms/zod-formik.ts`.
- Negative: the team learns two form libraries; Formik stays limited to the supplier form.
- Review check: a Route Handler that writes to the database without `safeParse` is rejected.

## Checklist

- [x] Registered in `docs/adr/decision-log.md`
- [ ] Reviewed in the Sprint 1 retro
- [ ] Status changed to Accepted
