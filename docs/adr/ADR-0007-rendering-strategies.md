# ADR-0007: One route per rendering strategy (SSR, SSG, ISR, CSR, Jamstack)

| Field | Value |
| --- | --- |
| Status | Accepted |
| Date | 2026-12-03 |
| Jira | [IP-24](https://brunosapedro123.atlassian.net/browse/IP-24) (epic IP-6) |
| Owner | Architect |
| Course requirement | Unit 2: SSR, SSG, ISR, CSR and Jamstack |
| Confluence | *4. Decisions (ADR) > ADR-0007 Rendering strategies* |
| Related | ADR-0002 (Next.js App Router), ADR-0005 (TanStack Query), IP-10 (rendering map), IP-44 (implementation) |

## Context

Unit 2 of the course asks us to show the five rendering strategies and to explain, for each one:

- **where** the code runs (server, build machine or browser),
- **when** the HTML is generated (on each request, at build time, or in the browser),
- **how** the content is updated (new request, new deploy, revalidation or client refetch).

If one page mixes strategies, the difference is hard to see in the demo. The app is a single
Next.js App Router project (ADR-0001, ADR-0002) with PostgreSQL and Prisma (ADR-0003).

## Decision

We build **one route per strategy**. Each route uses only its strategy and shows a `RenderBadge`
with the strategy name and the time the HTML was generated.

| Strategy | Route | Where it runs | When it is generated | How it is updated |
| --- | --- | --- | --- | --- |
| SSR | `/dashboard` | Server, on every request | On each request | On each request (always fresh stock indicators) |
| SSG | `/about` | Build machine (`next build`) | `next build` | Only with a new deploy |
| ISR | `/catalog` | Server, in the background | At build, then regenerated | `revalidate = 60` (time) and `revalidateTag("products")` after a product changes (on demand) |
| CSR | `/products` | Browser | In the browser after load | TanStack Query refetch and invalidation after a mutation |
| Jamstack | `/catalog-static` | Static HTML from a CDN + browser | Build (static HTML shell) | The browser calls `GET /api/public/products` |

### How each route is built (App Router)

- **SSR `/dashboard`:** `export const dynamic = "force-dynamic"`. The Server Component reads
  PostgreSQL with Prisma on every request. Only for logged-in users.
- **SSG `/about`:** no dynamic data and no request APIs (`cookies()`, `headers()`). Next.js
  pre-renders it at build time. The badge time equals the build time.
- **ISR `/catalog`:** `export const revalidate = 60`. Product data is read through a cached
  function tagged `products`. The product Route Handlers (create, update, delete) call
  `revalidateTag("products")` so the catalog changes without a new deploy. (In Next.js 16 the
  call takes a second argument, for example `revalidateTag("products", "max")`; the boilerplate
  in IP-17 fixes the version.)
- **CSR `/products`:** a Client Component (`"use client"`) with TanStack Query (`useQuery` for the
  list, `useMutation` + `invalidateQueries(["products"])` after a change). The server sends an
  empty shell; the data appears after the request in the browser.
- **Jamstack `/catalog-static`:** a static page (no server data at build) whose client code
  fetches the public, read-only endpoint `GET /api/public/products`. The endpoint returns only
  public fields (id, SKU, name, price, stock; see the API contract, Confluence 6.1) and no supplier or user data.

### Evidence for the demo

- Every page shows `RenderBadge` with the strategy and the generation time.
- The output of `next build` is captured: `○` static (`/about`, `/catalog-static`), `ƒ`
  dynamic (`/dashboard`) and ISR with its revalidate time (`/catalog`).
- Editing a product in `/products` updates `/catalog` without a deploy.

### Pages Router equivalent (for the defense)

| Strategy | Pages Router |
| --- | --- |
| SSR | `getServerSideProps` |
| SSG | `getStaticProps` |
| ISR | `getStaticProps` with `revalidate: 60` and `res.revalidate("/catalog")` on demand |
| CSR | `useEffect` or TanStack Query in the page component |
| Jamstack | Static page (`next export` style) + client `fetch` to an API |

IP-10 explains this in more detail in `docs/architecture/rendering-map.md`.

### Implementation note (IP-44)

The project enables `cacheComponents` in Next.js 16, so `export const dynamic` and `export const revalidate`
do not exist. The decision is the same, but the code uses `connection()` inside `<Suspense>` (SSR) and
`"use cache"` with `cacheLife` and `cacheTag` (SSG and ISR). In the output of `next build`, `/dashboard`
and `/products` are `◐` (partial prerender), not `ƒ`. The real code is in
[rendering-map.md](../architecture/rendering-map.md).

## Alternatives considered

| Alternative | Why we did not choose it |
| --- | --- |
| One page that mixes strategies | The difference is not visible in the demo and is hard to explain |
| Only SSR and CSR (the common case) | Does not meet Unit 2: SSG, ISR and Jamstack are required |
| A separate static site (Astro, Hugo) for Jamstack | Adds another project and deploy; Next.js static output already shows the idea |
| Build the app with the Pages Router | ADR-0002 chose the App Router; the Pages Router is only explained as an equivalent |

## Consequences

- Positive: each strategy is isolated, easy to show and easy to explain in the individual defense.
- Positive: the `RenderBadge` and the `next build` output give visible evidence.
- Negative: `/catalog` and `/catalog-static` show similar data in two ways; this is on purpose.
- Negative: product mutations must remember to revalidate the `products` tag (checked in the PR
  review of IP-38 and IP-44).
- Rule: `/api/public/products` and `/api/public/ai/chat` are the only public endpoints with catalog data; they never return private fields.

## Checklist

- [x] Registered in `docs/adr/decision-log.md`
- [ ] Reviewed in the Sprint 1 retro
- [ ] Status changed to Accepted
