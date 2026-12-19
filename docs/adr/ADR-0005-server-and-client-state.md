# ADR-0005: TanStack Query for server state, Zustand for client state

| Field | Value |
| --- | --- |
| Status | Proposed |
| Date | 2026-12-03 |
| Jira | [IP-22](https://brunosapedro123.atlassian.net/browse/IP-22) (epic IP-6) |
| Owner | Architect |
| Course requirement | Unit 1: TanStack Query (2 queries, 1 mutation, states, invalidation) and a global store shared by several components |
| Confluence | *4. Decisions (ADR) > 4.5 ADR-0005 — Server and client state* |
| Related | ADR-0002 (App Router), ADR-0007 (CSR route `/products`), IP-29 (UI store), IP-30 (product list), IP-33 (store) |

## Context

Unit 1 of the course asks for:

- **TanStack Query** with at least 2 queries and 1 mutation, showing loading, error and success
  states, and cache invalidation after the mutation.
- A **global store** that several components share.

The app has two kinds of state:

- **Server state:** data that lives in PostgreSQL and comes from the API (products, categories,
  suppliers, movements, dashboard data). It can be stale, it must be refetched and it is shared
  with other users.
- **Client state:** data that only lives in the browser (inventory filters, the movement form
  draft, the theme, whether the menu is open). The server does not know it.

If both kinds are mixed in one tool, the same data ends up in two places and gets out of sync.

## Decision

### Server state: TanStack Query

- All reads of API data in Client Components use `useQuery`, and all writes use `useMutation`.
- After a successful mutation, the related keys are invalidated with
  `queryClient.invalidateQueries`, so the lists refetch.
- One `QueryClientProvider` in `src/app/providers.tsx`. Hooks live per feature in
  `src/features/<feature>/api.ts`.
- Query keys follow one pattern:

| Key | Used for |
| --- | --- |
| `["products"]` | Product list (with filters as a second item: `["products", filters]`) |
| `["products", id]` | One product |
| `["categories"]`, `["suppliers"]` | Lists for selects and CRUD screens |
| `["movements"]` | Movement history |
| `["dashboard"]` | Dashboard indicators refreshed by realtime events |

- Minimum for the course (built in IP-30 and IP-31):
  - Query 1: product list (`/products`, the CSR route of ADR-0007).
  - Query 2: categories (or suppliers) for the product form select.
  - Mutation: create a stock movement, then invalidate `["products"]`, `["movements"]` and `["dashboard"]`.
  - Each screen shows loading (skeleton), error (message + retry) and empty states.
- Default options: `staleTime: 30_000`, `retry: 1`, `refetchOnWindowFocus: true`.
- Realtime (IP-39): when a `movement.created` or `stock.low` event arrives, the client
  invalidates the same keys instead of editing the cache by hand.

### Client state: Zustand

Stores in `src/stores/`, each one small and with one job:

| Store | State | Used by | Persisted |
| --- | --- | --- | --- |
| `ui-store.ts` | theme (`light` / `dark`), sidebar open | Layout, theme toggle, header | Yes, theme only (`persist` middleware, `localStorage`) |
| `inventory-filters-store.ts` | search text, category, low-stock only | Filter bar, product table, URL sync | No |
| `movement-draft-store.ts` | product, type IN/OUT, quantity, reason being typed | Movement form, product row "Add movement" button | No (cleared after the mutation succeeds) |

The filters store is the shared store the course asks for: the filter bar writes it and the
product table and counters read it. Its values are passed to the query key
(`["products", filters]`), so TanStack Query fetches the right data.

### The rule

**Never copy server data into Zustand.** Zustand holds only what the user is doing in the
browser. If a component needs products, it calls the TanStack Query hook, not a store.

## Alternatives considered

| Alternative | Why we did not choose it |
| --- | --- |
| Redux Toolkit (+ RTK Query) | More boilerplate (slices, actions, provider) for a small app; the course asks for TanStack Query by name |
| Context API as the global store | Every consumer re-renders when any value changes, and it is not a real store (no selectors, no middleware like `persist`) |
| Only TanStack Query, no store | Filters and the form draft are not server data; keeping them in the cache would be a misuse |
| SWR | Similar to TanStack Query but the course asks for TanStack Query, and its mutations and devtools are weaker |
| Jotai or Recoil | Atom model is fine but less known by the team; Zustand is simpler to explain |

## Consequences

- Positive: each kind of state has one owner, so data does not get out of sync.
- Positive: loading, error and refetch logic is handled by TanStack Query, not written by hand.
- Positive: Zustand stores are tiny and can be read outside React (for example in the realtime hook).
- Negative: two libraries to learn; mitigated by the key table and the rule above.
- Negative: Server Components (SSR, SSG, ISR routes of ADR-0007) do not use these hooks; they read
  the database directly. TanStack Query is only for Client Components.
- Review check: a PR that stores API data in a Zustand store is rejected.

## Checklist

- [x] Registered in `docs/adr/decision-log.md`
- [ ] Reviewed in the Sprint 1 retro
- [ ] Status changed to Accepted
