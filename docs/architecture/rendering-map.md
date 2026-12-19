# Rendering map

Jira: [IP-10](https://brunosapedro123.atlassian.net/browse/IP-10) · Confluence: *1. Architecture > 1.3 Rendering map*
Decision: [ADR-0007](../adr/decision-log.md#adr-0007--una-ruta-por-estrategia-de-rendering-ip-24). Implementation: IP-44 (IP-30 for `/products`).

For each route: **where** the code runs, **when** the HTML is generated and **how** it is updated.
Every page shows a `RenderBadge` with its strategy and the time the HTML was generated, so the
difference is visible in the demo.

## 1. The five routes

| Route | Strategy | Where it runs | When the HTML is generated | How it is updated | Data source | Login |
| --- | --- | --- | --- | --- | --- | --- |
| `/dashboard` | SSR | Server (Node.js), on every request | On each request | Always fresh: each reload runs the query again | Prisma (indicators, low stock) | Yes |
| `/about` | SSG | Build machine | Once, in `next build` | Only with a new build and deploy | Static text | No |
| `/catalog` | ISR | Server, in the background | At build, then regenerated | Time: `"use cache"` + `cacheLife({ revalidate: 60 })`. On demand: `revalidateTag("products", "max")` after a product change | Prisma through a cached function tagged `products` | No |
| `/products` | CSR | Browser | The server sends a shell; the list is drawn in the browser | TanStack Query refetch, invalidation after a mutation and after realtime events | `GET /api/products` | Yes |
| `/catalog-static` | Jamstack | Static HTML (CDN) + browser JavaScript | Shell in `next build`; data in the browser | Every visit calls the public API | `GET /api/public/products` | No |

## 2. How each one is coded (App Router)

`next.config.ts` enables `cacheComponents: true`, so route segment exports (`export const dynamic` and `export const revalidate`) are not used.

```tsx
// /dashboard - SSR (connection()/cookies() inside <Suspense>)
import { Suspense } from "react";
import { connection } from "next/server";

async function DashboardContent() {
  await connection(); // or cookies() for session; runs on every request
  const summary = await getInventorySummary(); // Prisma, runs on every request
  return <Dashboard summary={summary} badge={{ strategy: "SSR", generatedAt: new Date() }} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

// /about - SSG (no dynamic data, no cookies()/headers()/connection())
export default function AboutPage() {
  return <About badge={{ strategy: "SSG", generatedAt: new Date() }} />; // date = build time
}

// /catalog - ISR ("use cache" + cacheLife + cacheTag)
import { cacheLife, cacheTag } from "next/cache";

async function getCatalogProducts() {
  "use cache";
  cacheLife({ revalidate: 60 });
  cacheTag("products");
  return queryCatalogProducts(); // Prisma query
}

export default async function CatalogPage() {
  const products = await getCatalogProducts();
  return <Catalog products={products} badge={{ strategy: "ISR", generatedAt: new Date() }} />;
}
// in PATCH/POST/DELETE /api/products: revalidateTag("products", "max")

// /products - CSR
"use client";
export default function ProductsPage() {
  const { data, isLoading, isError } = useProducts(filters); // TanStack Query
  // ...
}

// /catalog-static - Jamstack: static page + client fetch to the public API
"use client";
export default function CatalogStaticPage() {
  const { data } = useQuery({ queryKey: ["public-products"], queryFn: () =>
    fetch("/api/public/products").then((r) => r.json()) });
  // ...
}
```

`/api/public/products` returns only active products and public fields (`id`, `sku`, `name`, `price`,
`stock`), as defined in the API contract (Confluence 6.1).

## 3. Timeline: when each route is generated

```mermaid
flowchart LR
    build["next build"] --> ssg["/about HTML (final)"]
    build --> isr0["/catalog HTML v1"]
    build --> jam["/catalog-static shell"]
    req["Each request"] --> ssr["/dashboard HTML (new every time)"]
    edit["Product edited<br/>revalidateTag('products', 'max')"] --> isr1["/catalog HTML v2<br/>(next visit)"]
    timer["60 s passed"] --> isr1
    browser["Browser"] --> csr["/products list<br/>(TanStack Query)"]
    browser --> jamdata["/catalog-static data<br/>(GET /api/public/products)"]
```

## 4. Evidence for the demo

1. `RenderBadge` on each page: strategy + generation time.
2. Output of `next build` (screenshot in IP-44): `○` static for `/about` and `/catalog-static`, `ƒ`
   dynamic for `/dashboard` and `/products`, and `/catalog` with its revalidate time.
3. Reload `/dashboard`: the time changes every time. Reload `/about`: the time never changes.
4. Edit a product in `/products`, then open `/catalog`: the change appears without a new deploy.
5. Open `/catalog-static` with the network tab: the HTML is static and the data comes from
   `GET /api/public/products`.

## 5. App Router vs Pages Router

The project uses the **App Router** (ADR-0002). This table is for the defense: the same strategies
in the older **Pages Router**.

| Strategy | App Router (this project) | Pages Router equivalent |
| --- | --- | --- |
| SSR | `connection()` / `cookies()` / `headers()` inside `<Suspense>` in a Server Component (`cacheComponents: true`) | `export async function getServerSideProps()` |
| SSG | Server Component with no dynamic data (default) | `export async function getStaticProps()` (+ `getStaticPaths` for dynamic routes) |
| ISR | `"use cache"` + `cacheLife({ revalidate: 60 })` + `cacheTag("products")`, invalidated with `revalidateTag("products", "max")` / `revalidatePath` | `getStaticProps` returning `{ revalidate: 60 }` + `res.revalidate("/catalog")` in an API route |
| CSR | Client Component (`"use client"`) with TanStack Query | Page component with `useEffect` or TanStack Query |
| Jamstack | Static page + client `fetch` to a Route Handler | Static page (`next export` style) + client `fetch` to `pages/api/*` |

Main differences:

| Topic | App Router | Pages Router |
| --- | --- | --- |
| Default component | Server Component (no JS sent unless `"use client"`) | Client component, hydrated |
| Data fetching | `async` components and cached functions | Special functions per page (`getServerSideProps`, `getStaticProps`) |
| Strategy is chosen | Per route/component, by `"use cache"` directives, `<Suspense>` and the APIs used | Per page, by which data function it exports |
| Layouts | Nested `layout.tsx` files | One `_app.tsx` + manual layouts |
| API | `app/api/**/route.ts` (Web `Request` / `Response`) | `pages/api/*.ts` (`req`, `res`) |
| Streaming | `loading.tsx` and Suspense built in | Not built in |
