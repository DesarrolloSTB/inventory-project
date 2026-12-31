# Rendering map

Jira: [IP-10](https://brunosapedro123.atlassian.net/browse/IP-10) · Confluence: *1. Architecture > 1.3 Rendering map*
Decision: [ADR-0007](../adr/ADR-0007-rendering-strategies.md). Implementation: IP-44 (IP-30 for `/products`).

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

`next.config.ts` enables `cacheComponents: true`, so the route segment exports (`export const dynamic`,
`revalidate` and `fetchCache`) do not exist. With this flag `new Date()` in a prerendered page must be
inside a `"use cache"` scope: this is why the static pages have one. The code is shortened here.

```tsx
// /dashboard - SSR: connection() inside <Suspense>. src/app/(dashboard)/dashboard/page.tsx
async function RequestTime() {
  await connection(); // what follows runs in every request
  return <RenderBadge strategy="SSR" generatedAt={new Date().toISOString()} />;
}

async function Indicators() {
  await connection();
  await requirePageUser();
  const [summary, lowStock] = await Promise.all([getInventorySummary(), getLowStockProducts()]);
  // ...
}

// /about - SSG: static text. src/app/(public)/about/page.tsx
export default async function AboutPage() {
  "use cache";
  cacheLife({ revalidate: Infinity, expire: Infinity }); // the date is always the date of the build
  const generatedAt = new Date().toISOString();
  // ...
}

// /catalog - ISR: cached data function. src/modules/products/server/index.ts
export async function getCatalog() {
  "use cache";
  cacheTag("products");
  const generatedAt = new Date().toISOString();
  const products = await listPublicProducts({ page: 1, pageSize: 100 }); // Prisma
  cacheLife({ revalidate: 60 });
  return { products, generatedAt };
}
// The Route Handlers that change products or stock call revalidateTag("products", "max").

// /products - CSR: TanStack Query. src/modules/products/ui/products-view.tsx
"use client";
const products = useProducts(params); // GET /api/products
<RenderBadge strategy="CSR" generatedAt={/* products.dataUpdatedAt */} />

// /catalog-static - Jamstack: static page like /about, and this part in the browser.
// src/modules/products/ui/public-catalog.tsx
"use client";
const { data, dataUpdatedAt } = usePublicProducts(); // GET /api/public/products
```

What the time of the badge means:

| Route | The time is |
| --- | --- |
| `/dashboard` | The current request |
| `/about` | The build |
| `/catalog` | The last time the server created the page |
| `/products` | The last time the browser received the data |
| `/catalog-static` | The build. A second line shows when the browser received the data |

### Details of `/catalog`

- `revalidateTag("products", "max")` marks the page as old. The first visit after a change can still
  receive the old page while the server creates the new one; the following visit gets the new one.
- If a product changes while the page is regenerating from an earlier change, that second change might
  not appear until the next regeneration (60 seconds and a visit, or another product change); the
  saved data is correct.
- If the database fails later, Next.js keeps the last good page.
- If the build has no database (CI), the build does not fail: the page starts with "The catalog is
  not ready yet" and is filled after the first visit.
- It shows the first 100 active products. Pages in the URL (`?page=2`) would make the route dynamic.

### Jamstack in `/catalog-static`

- **Prebuilt presentation:** `next build` writes the HTML once, without products.
- **Decoupled API:** the page only knows `GET /api/public/products`. Another site could use the same API.
- **CDN distribution:** the HTML is the same for everyone and answers `Cache-Control: s-maxage=31536000`,
  so a CDN can keep it near the visitor. On Vercel (IP-50) this is automatic; `next start` serves the
  same file from our server.

`/api/public/products` returns only active products and public fields (`id`, `sku`, `name`, `price`,
`stock`), as defined in the API contract (Confluence 6.1).

## 3. Timeline: when each route is generated

```mermaid
flowchart LR
    build["next build"] --> ssg["/about HTML (final)"]
    build --> isr0["/catalog HTML v1"]
    build --> jam["/catalog-static shell"]
    req["Each request"] --> ssr["/dashboard HTML (new every time)"]
    edit["Product edited<br/>revalidateTag('products', 'max')"] --> isr1["/catalog HTML v2<br/>(created in the background)"]
    timer["60 s passed"] --> isr1
    browser["Browser"] --> csr["/products list<br/>(TanStack Query)"]
    browser --> jamdata["/catalog-static data<br/>(GET /api/public/products)"]
```

## 4. Evidence for the demo

1. `RenderBadge` on each page: strategy + generation time. `/about` has a table with links to the five routes.
2. Output of `next build` (2026-12-25, Next.js 16.4.6, only the five routes):

   ```text
   Route (app)                  Revalidate  Expire
   ├ ○ /about
   ├ ○ /catalog                         1m      1y
   ├ ○ /catalog-static
   ├ ◐ /dashboard
   ├ ◐ /products

   ○  (Static)             prerendered as static content
   ◐  (Partial Prerender)  prerendered as static HTML with dynamic server-streamed content
   ƒ  (Dynamic)            server-rendered on demand
   ```

   `/dashboard` and `/products` are partial: their frame is static and the part that needs the session
   is created in each request. The `ƒ` routes of the project are the Route Handlers (`/api/*`).
3. Reload `/dashboard`: the time changes every time. Reload `/about`: the time never changes.
4. Edit a product in `/products`, then reload `/catalog` twice: the change appears without a new build.
5. Open `/catalog-static` with the network tab: the HTML has no products and the data comes from
   `GET /api/public/products`.

Use `pnpm build` and `pnpm --filter @inventory/web start` for the demo. In `pnpm dev` nothing is prerendered.
`apps/web/tests/e2e/rendering.spec.ts` checks points 3, 4 and 5.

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
