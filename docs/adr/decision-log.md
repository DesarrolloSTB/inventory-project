# Architecture decision log

| ADR | Decision | Jira | Status |
| --- | --- | --- | --- |
| [ADR-0001](#adr-0001--una-app-nextjs--módulos-independientes-en-services-ip-18) | One Next.js app with independent modules in `services/` | IP-18 | Superseded by ADR-0012 |
| [ADR-0002](#adr-0002--nextjs-app-router--typescript-estricto-ip-19) | Next.js App Router with strict TypeScript | IP-19 | Accepted |
| [ADR-0003](./ADR-0003-postgresql-prisma.md) | PostgreSQL and Prisma | IP-20 | Accepted |
| [ADR-0004](./ADR-0004-authentication-and-roles.md) | Authentication and roles | IP-21 | Accepted |
| [ADR-0005](#adr-0005--tanstack-query--zustand-ip-22) | TanStack Query + Zustand | IP-22 | Accepted |
| [ADR-0006](#adr-0006--react-hook-form--zod-formik-como-comparación-ip-23) | React Hook Form + Zod; Formik as comparison | IP-23 | Accepted |
| [ADR-0007](#adr-0007--una-ruta-por-estrategia-de-rendering-ip-24) | One route per rendering strategy | IP-24 | Accepted |
| [ADR-0008](./ADR-0008-communication-mechanisms.md) | Communication mechanisms | IP-25 | Accepted |
| [ADR-0009](#adr-0009--tailwind--shadcnui-chakra-y-mui-en-lab-ip-26) | Tailwind + shadcn/ui; Chakra and MUI in `/lab` | IP-26 | Accepted |
| [ADR-0010](#adr-0010--pruebas-con-vitest-y-playwright-ci-en-github-actions-ip-27) | Tests with Vitest and Playwright; CI in GitHub Actions | IP-27 | Accepted |
| [ADR-0011](#adr-0011--despliegue-vercel--neon-con-respaldo-en-docker-compose-ip-28) | Vercel + Neon deployment with Docker Compose fallback | IP-28 | Accepted |
| [ADR-0012](./ADR-0012-modular-monolith-turborepo.md) | Modular monolith managed with Turborepo (supersedes ADR-0001) | IP-56 | Accepted |

The team accepts ADR-0002 to ADR-0011 with the approval of the IP-55 pull request.
Alcance de referencia: `docs/requirements/requirements.md`.

---

## ADR-0001 — Una app Next.js + módulos independientes en `services/` (IP-18)
- **Estado**: Superseded por [ADR-0012](./ADR-0012-modular-monolith-turborepo.md) (IP-56).
- **Contexto**: es un mini proyecto de 3 personas. WebSocket necesita un proceso persistente que los
  Route Handlers de Next.js no ofrecen, y el enunciado permite gRPC y SOAP como módulos ejecutables independientes.
- **Decisión**: una sola app Next.js en la raíz (`src/`) con un único `package.json`. Tres módulos Node
  pequeños en `services/realtime`, `services/grpc` y `services/soap`, ejecutados con `tsx`.
- **Alternativas**: monorepo con pnpm workspaces y paquetes (más configuración sin beneficio a esta escala);
  todo dentro de Next.js (inviable para WebSocket y gRPC).
- **Consecuencias**: estructura simple de explicar en la defensa; `docker compose` levanta base de datos y servicios.

## ADR-0002 — Next.js App Router + TypeScript estricto (IP-19)
- **Contexto**: la Unidad 2 pide SSR/SSG/ISR/CSR/Jamstack y comparar App Router con Pages Router.
- **Decisión**: App Router (Server Components y Route Handlers) con `strict: true`. El equivalente en
  Pages Router (`getServerSideProps`, `getStaticProps`, `revalidate`) se documenta en `rendering-map.md`.
- **Alternativas**: Pages Router (modelo anterior); SPA con Vite (no cubre SSR ni ISR).
- **Consecuencias**: hay que marcar con `"use client"` los componentes interactivos.

## ADR-0003 — PostgreSQL + Prisma (IP-20)
- **Contexto**: RF-09 exige persistencia real y MON-04 prevención de inyección.
- **Decisión**: PostgreSQL 16 (Docker en local, Neon en la nube) con Prisma. Sin SQL crudo. Cada movimiento
  y su cambio de stock van en `prisma.$transaction`.
- **Alternativas**: Drizzle (más SQL manual); MongoDB (relaciones débiles para inventario).
- **Consecuencias**: migraciones versionadas y seed reproducible.

## ADR-0004 — Auth.js con credenciales y dos roles (IP-21)
- **Contexto**: RF-01, RF-02, MON-02 y MON-03; el enunciado pide al menos dos roles.
- **Decisión**: Auth.js (Credentials provider), contraseñas con bcrypt, sesión en cookie httpOnly/SameSite.
  Roles `ADMIN` (todo + usuarios) y `OPERATOR` (lectura + movimientos). Autorización con `requireRole()` en
  cada Route Handler, no solo ocultando botones.
- **Alternativas**: Clerk (servicio externo, menos evidencia propia); JWT manual (más riesgo).
- **Consecuencias**: cada endpoint de escritura tiene una prueba de 401/403.

## ADR-0005 — TanStack Query + Zustand (IP-22)
- **Contexto**: la Unidad 1 pide TanStack Query (2 queries, 1 mutation, estados, invalidación) y un store global.
- **Decisión**: TanStack Query para datos del servidor; Zustand para filtros de búsqueda (compartidos por
  barra de filtros, tabla y paginación) y tema claro/oscuro persistido.
- **Alternativas**: Redux Toolkit (más código); Context API (no es un store).
- **Consecuencias**: regla: los datos del servidor no se copian en Zustand.

## ADR-0006 — React Hook Form + Zod; Formik como comparación (IP-23)
- **Contexto**: se piden 2 formularios con RHF, 1 con Formik y una comparación; MON-01 exige validar en servidor.
- **Decisión**: RHF + `zodResolver` en Producto y Movimiento; Formik en Proveedor. Los esquemas Zod están en
  `packages/schemas` y los reutilizan los Route Handlers. Comparación en `docs/design/forms-comparison.md`.
- **Consecuencias**: una sola definición de reglas para cliente y servidor.

## ADR-0007 — Una ruta por estrategia de rendering (IP-24)
| Estrategia | Ruta | Cuándo se genera | Cómo se actualiza |
|---|---|---|---|
| SSR | `/dashboard` | En cada request | En cada request |
| SSG | `/about` | `next build` | Con un nuevo deploy |
| ISR | `/catalog` | Build y regeneración | `revalidate = 60` y `revalidateTag("products")` |
| CSR | `/products` | En el navegador | TanStack Query + invalidación |
| Jamstack | `/catalog-static` | Build (HTML estático) | Datos desde `GET /api/public/products` |
- **Consecuencias**: cada página muestra estrategia y hora de generación para la demo.

## ADR-0008 — Un caso real por mecanismo de comunicación (IP-25)
| Mecanismo | Caso | Ubicación |
|---|---|---|
| REST | CRUD de productos, categorías, proveedores, movimientos y usuarios | `apps/web/src/app/api/*` |
| WebSocket | Alerta `stock.low` y refresco del dashboard | `apps/realtime` |
| Webhook | Proveedor confirma entrega → movimiento `IN` (firma HMAC-SHA256 + timestamp) | `apps/web/src/app/api/webhooks/supplier` |
| GraphQL | `inventorySummary` (query) y `updateMinStock` (mutation) | `apps/web/src/app/api/graphql` |
| gRPC | `stock-service` pide precios a `pricing-service` (valoración) | `apps/grpc`, `apps/grpc/proto/inventory.proto` |
| SOAP | `GetExchangeRate` con WSDL, consumido para mostrar precio en otra moneda | `apps/soap` |
- **Consecuencias**: ningún mecanismo duplica a otro, como pide el enunciado.

## ADR-0009 — Tailwind + shadcn/ui; Chakra y MUI en `/lab` (IP-26)
- **Decisión**: tokens en variables CSS de Tailwind y componentes shadcn/ui (accesibles, basados en Radix).
  Chakra UI en `/lab/chakra` y Material UI en `/lab/mui`, aislados del resto.
- **Consecuencias**: el núcleo usa una sola librería de UI; los demos quedan documentados como comparación.

## ADR-0010 — Pruebas con Vitest y Playwright; CI en GitHub Actions (IP-27)
- **Decisión**: Vitest para unitarias (esquemas, servicio de movimientos, firma del webhook) y Playwright para
  E2E (login, CRUD de producto, 403 de OPERATOR). GitHub Actions: lint → typecheck → test → build.
  Revisión de vulnerabilidades con `pnpm audit` (MON-08).
- **Alternativas**: Jest (más lento con TypeScript/ESM); Cypress (más pesado).

## ADR-0011 — Despliegue: Vercel + Neon, con respaldo en Docker Compose (IP-28)
- **Decisión**: la app web en Vercel y PostgreSQL en Neon; `apps/realtime` en Render. gRPC y SOAP se
  demuestran en local por ser módulos independientes. `docker compose up` + `pnpm dev` reproduce todo en local.
- **Alternativas**: un VPS con todo en compose (más mantenimiento).
- **Consecuencias**: CORS y orígenes permitidos por variable de entorno (MON-07).
