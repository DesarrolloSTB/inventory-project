# Matriz de cumplimiento

Cada requisito del enunciado, su implementación y dónde se evidencia. Las rutas usan la
estructura real: un monorepo Turborepo con `apps/*` y `packages/*` (ADR-0012).

- `apps/web`: monolito modular Next.js 16 (`src/modules/{auth,products,categories,suppliers,movements,dashboard,ai}`; cada módulo expone solo su `index.ts`).
- `apps/realtime`, `apps/grpc`, `apps/soap`: servicios independientes.
- `packages/db`, `packages/schemas`, `packages/ui`, `packages/typescript-config`, `packages/eslint-config`: código y configuración compartidos.

**Estado al 2026-12-28 (rama `dev`).** *Hecho*: está en el código y se probó. *Parcial*: falta la parte
indicada. *Pendiente*: no existe todavía. El inicio de sesión y los roles (IP-37) ya
funcionan con sesión real.

## Requisitos funcionales

| Requisito | Estado | Implementación | Ubicación | Evidencia |
|---|---|---|---|---|
| RF-01 Login/logout | Hecho | Auth.js Credentials, sesión httpOnly | `apps/web/src/auth.ts`, `apps/web/src/app/login`, `apps/web/src/proxy.ts` | `apps/web/tests/e2e/auth.spec.ts`, `apps/web/tests/unit/login.test.ts` |
| RF-02 Roles | Hecho | `ADMIN` y `OPERATOR`; `requireRole()` en cada handler; gestión de usuarios en `/users` | `apps/web/src/lib/authz.ts`, `apps/web/src/app/api/**` | `apps/web/tests/e2e/auth.spec.ts`, `apps/web/tests/unit/authz.test.ts`, `apps/web/tests/api-roles.test.ts`, `apps/web/tests/graphql.test.ts` |
| RF-03 CRUD + movimientos | Hecho | Category, Supplier, Product y Movement | `apps/web/src/app/api/*`, `apps/web/src/modules/*/{server,ui}` | `apps/web/tests/e2e/crud.spec.ts`, `apps/web/tests/e2e/inventory.spec.ts`, [inventory.http](../api-contracts/inventory.http), `apps/web/tests/unit/movement-service.test.ts` |
| RF-04 Validación | Hecho | Zod + RHF / Formik, errores por campo y toast | `packages/schemas`, `apps/web/src/modules/*/ui` | `packages/schemas/tests/`, `apps/web/tests/zod-formik.test.ts` |
| RF-05 Búsqueda/filtros | Hecho | `q`, categoría, stock bajo y paginación | `apps/web/src/app/api/products/route.ts`, `apps/web/src/modules/products/ui` | `apps/web/tests/e2e/inventory.spec.ts`, `packages/schemas/tests/list-query.test.ts`, `apps/web/tests/product-filters-store.test.ts` |
| RF-06 Dashboard | Hecho | Totales, valor, stock bajo, 7 días | `apps/web/src/app/(dashboard)/dashboard/page.tsx`, `apps/web/src/modules/dashboard` | `apps/web/tests/e2e/inventory.spec.ts`, `apps/web/tests/e2e/realtime.spec.ts`, `apps/web/tests/dashboard.test.tsx` |
| RF-07 API + realtime | Hecho | REST, GraphQL, webhook, gRPC, SOAP, WS | `apps/web/src/app/api/*`, `apps/realtime`, `apps/grpc`, `apps/soap` | Tabla de la Unidad 3 |
| RF-08 Responsive | Hecho | Tailwind mobile-first | `packages/ui`, `apps/web/src/app` | [accessibility-checklist.md](../design/accessibility-checklist.md) (360, 768 y 1440 px), `apps/web/tests/e2e/responsive.spec.ts` |
| RF-09 Persistencia | Hecho | PostgreSQL + Prisma, migración y seed | `packages/db` | `packages/db/prisma/migrations`, `pnpm db:migrate && pnpm db:seed` |
| RF-10 Errores | Hecho | Páginas de error, estados de Query, errores uniformes | `apps/web/src/lib/errors.ts`, `apps/web/src/app/error.tsx` | `apps/web/tests/errors.test.ts`, `apps/web/tests/server-errors.test.ts` |

## Unidad 1 — Ecosistema React

| Tecnología | Estado | Dónde | Evidencia |
|---|---|---|---|
| TanStack Query | Hecho | Queries y mutations con invalidación en `/products` (`apps/web/src/modules/products/api.ts`), `/categories`, `/suppliers` y `/movements` (`apps/web/src/modules/*/ui/api.ts`) | `apps/web/tests/products-query.test.ts`, `apps/web/tests/e2e/crud.spec.ts` |
| Tailwind CSS | Hecho | Estilos globales, tokens y componentes (`packages/ui`) | `apps/web/src/app/globals.css` |
| Zustand | Hecho | Filtros de productos y preferencia de tema (`apps/web/src/stores`) | `apps/web/tests/product-filters-store.test.ts` |
| React Hook Form | Hecho | Formularios de Producto, Movimiento y Categoría (`apps/web/src/modules/*/ui`) | `/products/new`, `/movements/new` |
| Formik | Hecho | Formulario de Proveedor (`apps/web/src/modules/suppliers/ui`) | `apps/web/tests/e2e/inventory.spec.ts`, `apps/web/tests/e2e/crud.spec.ts`, [forms-comparison.md](../design/forms-comparison.md) |
| Chakra UI | Hecho | Demo aislada en `/lab/chakra` (`apps/web/src/app/lab/chakra`) | [ui-libraries-evaluation.md](../design/ui-libraries-evaluation.md) |
| Material UI | Hecho; la tabla de proveedores pide iniciar sesión | Demo aislada en `/lab/mui` (`apps/web/src/app/lab/mui`) | [ui-libraries-evaluation.md](../design/ui-libraries-evaluation.md) |

## Unidad 2 — Rendering

| Ruta | Estrategia | Estado | Evidencia |
|---|---|---|---|
| `/dashboard` | SSR | Hecho | `connection()` en `<Suspense>`: el servidor consulta en cada request; `apps/web/tests/e2e/rendering.spec.ts` |
| `/about` | SSG | Hecho | `apps/web/src/app/(public)/about`, `apps/web/tests/e2e/rendering.spec.ts` |
| `/catalog` | ISR | Hecho | `getCatalog()` con `cacheLife` y `cacheTag` (`apps/web/src/modules/products/server`), `apps/web/tests/e2e/rendering.spec.ts` |
| `/products` | CSR | Hecho | Fetch en el navegador (`apps/web/src/modules/products/ui/products-view.tsx`) |
| `/catalog-static` | Jamstack | Hecho | `apps/web/src/app/(public)/catalog-static`, `apps/web/tests/e2e/rendering.spec.ts` |

## Unidad 3 — Comunicación

| Mecanismo | Caso | Estado | Evidencia |
|---|---|---|---|
| REST | CRUD y movimientos | Hecho | [openapi.yaml](../api-contracts/openapi.yaml), `apps/web/tests/api-roles.test.ts` |
| WebSocket | `stock.low`, `movement.created` | Hecho | [websocket-events.md](../api-contracts/websocket-events.md), `apps/realtime/tests/server.test.ts`, `apps/web/tests/unit/realtime.test.ts`, `apps/web/tests/e2e/realtime.spec.ts` |
| Webhook | Entrega de proveedor → movimiento IN | Hecho | [webhook-supplier.md](../api-contracts/webhook-supplier.md), `apps/web/tests/e2e/webhook.spec.ts` |
| GraphQL | `inventorySummary`, `updateMinStock` | Hecho | [schema.graphql](../api-contracts/schema.graphql), `apps/web/tests/graphql.test.ts`, `apps/web/tests/e2e/inventory.spec.ts` |
| gRPC | Valoración de inventario | Hecho | [inventory.proto](../api-contracts/inventory.proto), `apps/grpc/tests/pricing.test.ts` |
| SOAP | `GetExchangeRate` | Hecho | [exchange-rate.md](../api-contracts/exchange-rate.md), `apps/soap/tests/server.test.ts` |

## Unidad 4 — OWASP

El detalle de cada control está en [owasp-matrix.md](../security/owasp-matrix.md).

| Control | Estado | Evidencia |
|---|---|---|
| MON-01 Validación en servidor | Hecho | `packages/schemas/tests/`, `apps/web/tests/api-roles.test.ts` |
| MON-02 Autenticación | Hecho | `apps/web/tests/unit/login.test.ts`, `apps/web/tests/e2e/auth.spec.ts` |
| MON-03 Autorización en servidor | Hecho | `apps/web/tests/unit/authz.test.ts`, `apps/web/tests/api-roles.test.ts`, `apps/web/tests/e2e/access.spec.ts` |
| MON-04 Inyección | Hecho | `apps/web/tests/e2e/security.spec.ts`; Prisma parametrizado, sin `$queryRawUnsafe` |
| MON-05 Secretos | Hecho | `.env` en `.gitignore`, `.env.example` sin valores reales, `apps/web/tests/e2e/security.spec.ts` |
| MON-06 Errores controlados | Hecho | `apps/web/tests/errors.test.ts` |
| MON-07 CORS, CSRF y cookies | Hecho | `apps/web/tests/e2e/security.spec.ts`, `apps/web/tests/unit/proxy.test.ts`, `apps/web/tests/unit/webhook-signature.test.ts`, `apps/realtime/tests/server.test.ts` |
| MON-08 Dependencias | Hecho: 0 en producción; 2 altas solo en herramientas de desarrollo, aceptadas con su motivo | [vulnerability-review.md](../security/vulnerability-review.md) |

## Unidad 5 — UI/UX

| Punto | Estado | Evidencia |
|---|---|---|
| Wireframes y tokens | Hecho | [ui-ux.md](../design/ui-ux.md) |
| Mobile-first y modo oscuro persistente | Hecho | [accessibility-checklist.md](../design/accessibility-checklist.md) |
| Microinteracciones y accesibilidad AA | Hecho; falta probar con un lector de pantalla real | [accessibility-checklist.md](../design/accessibility-checklist.md) |
| Interfaz con IA en `/products` | Hecho; falta la prueba manual con una clave real de la API | [ai-interface.md](../design/ai-interface.md), `apps/web/tests/unit/ai-search.test.ts`, `apps/web/tests/e2e/ai-search.spec.ts` |

## Entregables

| Entregable | Estado | Dónde |
|---|---|---|
| README y `.env.example` | Hecho | [README.md](../../README.md), `.env.example` |
| Aplicación desplegada | Pendiente (IP-50); se puede ejecutar en local | [README.md](../../README.md) |
| Informe técnico | Hecho; falta la URL pública (IP-50) | [technical-report.md](../report/technical-report.md) |
| Evidencias de pruebas | Hecho | [test-evidence.md](../testing/test-evidence.md) |
| Presentación y defensa | Parcial: guion hecho; faltan la presentación y el ensayo (IP-53) | [demo-script.md](demo-script.md) |

## Fuera de alcance

Almacenes, transferencias, auditoría persistida, notificaciones guardadas, exportaciones, KPIs
avanzados, tercer rol, PWA y automatizaciones de CI (Dependabot, gitleaks, husky).
