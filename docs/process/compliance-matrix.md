# Matriz de cumplimiento

Cada requisito del enunciado, su implementación y dónde se evidencia. Las rutas usan la
estructura real: un monorepo Turborepo con `apps/*` y `packages/*` (ADR-0012).

- `apps/web`: monolito modular Next.js 16 (`src/modules/{auth,products,categories,suppliers,movements,dashboard,ai}`; cada módulo expone solo su `index.ts`).
- `apps/realtime`, `apps/grpc`, `apps/soap`: servicios independientes.
- `packages/db`, `packages/schemas`, `packages/ui`, `packages/typescript-config`, `packages/eslint-config`: código y configuración compartidos.

## Requisitos funcionales

| Requisito | Implementación | Ubicación | Evidencia |
|---|---|---|---|
| RF-01 Login/logout | Auth.js Credentials, sesión httpOnly | `apps/web/src/auth.ts`, `apps/web/src/app/login` | E2E login/logout |
| RF-02 Roles | `ADMIN` y `OPERATOR`; `requireRole()` en servidor | `apps/web/src/lib/authz.ts`, `apps/web/src/app/api/**` | E2E 403 |
| RF-03 CRUD + movimientos | Category, Supplier, Product y Movement | `apps/web/src/modules/*`, `apps/web/src/app/api/*` | CRUD en UI y API |
| RF-04 Validación | Zod + RHF / Formik, errores por campo y toast | `packages/schemas`, `apps/web/src/modules/*/ui` | Tests de validación |
| RF-05 Búsqueda/filtros | `q`, categoría, stock bajo y paginación | `apps/web/src/app/api/products/route.ts`, `/products` | Demo con 3 páginas |
| RF-06 Dashboard | Totales, valor, stock bajo, 7 días | `apps/web/src/app/dashboard/page.tsx` | Captura SSR |
| RF-07 API + realtime | REST, GraphQL, webhook, gRPC, SOAP, WS | `apps/web/src/app/api/*`, `apps/realtime`, `apps/grpc`, `apps/soap` | Eventos en vivo |
| RF-08 Responsive | Tailwind mobile-first | `packages/ui`, `apps/web/src/app` | Capturas 360/768/1440 |
| RF-09 Persistencia | PostgreSQL + Prisma, migración y seed | `packages/db` | `prisma studio` |
| RF-10 Errores | Error boundaries, estados de Query, errores uniformes | `apps/web/src/lib/errors.ts`, `apps/web/src/app/error.tsx` | Test de error sin stack |

## Unidad 1 — Ecosistema React

| Tecnología | Dónde |
|---|---|
| TanStack Query | `/products`: queries de productos/categorías y mutations con invalidación (`apps/web/src/modules/products/ui`) |
| Tailwind CSS | Estilos globales, tokens y componentes (`packages/ui`) |
| Zustand | Filtros de productos y preferencia de tema (`apps/web/src/stores`) |
| React Hook Form | Formularios de Producto y Movimiento (`apps/web/src/modules/*/ui`) |
| Formik | Formulario de Proveedor + `docs/design/forms-comparison.md` (`apps/web/src/modules/suppliers/ui`) |
| Chakra UI | Demo aislada en `/lab/chakra` (`apps/web/src/app/lab/chakra`) |
| Material UI | Demo aislada en `/lab/mui` (`apps/web/src/app/lab/mui`, proveedores, tema propio) |

## Unidad 2 — Rendering

| Ruta | Estrategia | Evidencia |
|---|---|---|
| `/dashboard` | SSR | `connection()` / `cookies()` en `<Suspense>`, hora distinta en cada request |
| `/about` | SSG | Hora fija del build |
| `/catalog` | ISR | `"use cache"`, `cacheLife({ revalidate: 60 })` + `cacheTag("products")` (`revalidateTag("products", "max")`) |
| `/products` | CSR | Fetch en el navegador |
| `/catalog-static` | Jamstack | HTML prebuild + API pública |

## Unidad 3 — Comunicación

| Mecanismo | Caso | Evidencia |
|---|---|---|
| REST | CRUD y movimientos | `openapi.yaml` |
| WebSocket | `stock.low`, `movement.created` | `websocket-events.md` |
| Webhook | Entrega de proveedor → movimiento IN | `webhook-supplier.md` |
| GraphQL | `inventorySummary`, `updateMinStock` | `schema.graphql` |
| gRPC | Valoración de inventario | `inventory.proto` |
| SOAP | `GetExchangeRate` | `exchange-rate.wsdl` |

## Unidad 4 — OWASP

`MON-01..08` implementados y probados según `docs/security/owasp-matrix.md`; revisión de
dependencias en `docs/security/vulnerability-review.md`.

## Unidad 5 — UI/UX

Wireframes y tokens en `docs/design/ui-ux.md`: mobile-first, modo oscuro persistente,
microinteracciones, accesibilidad AA e interfaz por IA en `/products`
(`docs/design/ai-interface.md`).

## Fuera de alcance

Almacenes, transferencias, auditoría persistida, notificaciones guardadas, exportaciones, KPIs
avanzados, tercer rol, PWA y automatizaciones de CI (Dependabot, gitleaks, husky).
