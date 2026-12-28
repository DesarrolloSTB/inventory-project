# Matriz OWASP (MON-01 .. MON-08)

Controles mínimos y cómo se verifican. Solo dos roles: `ADMIN` y `OPERATOR`.

| ID | Control | OWASP 2021 | Implementación | Ubicación | Prueba |
|---|---|---|---|---|---|
| **MON-01** | Validación en servidor | A03 Injection, A04 Insecure Design | Esquemas Zod en cada endpoint que recibe datos (REST, GraphQL y webhook); rechazo de campos extra y cantidades ≤ 0 | `packages/schemas/src`, `apps/web/src/lib/request.ts` | `packages/schemas/tests/`, `apps/web/tests/errors.test.ts`, `apps/web/tests/e2e/security.spec.ts`: un campo extra → `400` |
| **MON-02** | Autenticación | A07 Identification and Authentication Failures | Auth.js Credentials, bcrypt (12 rondas), cookie `HttpOnly; SameSite=Lax` (`Secure` con HTTPS), 5 intentos por minuto en el login | `apps/web/src/auth.ts`, `apps/web/src/modules/auth/server` | `apps/web/tests/unit/login.test.ts`: mensaje genérico y 6.º intento bloqueado; `apps/web/tests/e2e/security.spec.ts`: cookie |
| **MON-03** | Autorización en servidor | A01 Broken Access Control | `requireRole()` en cada endpoint privado; el rol se lee de la base en cada petición; la UI solo oculta botones | `apps/web/src/lib/authz.ts`, `apps/web/src/app/api/**/route.ts` | `apps/web/tests/unit/authz.test.ts`, `apps/web/tests/api-roles.test.ts`, `apps/web/tests/e2e/access.spec.ts`, `apps/web/tests/e2e/auth.spec.ts`: OPERATOR → `403` |
| **MON-04** | Inyección | A03 Injection | Prisma parametriza todas las consultas. Hay `$queryRaw` solo en el dashboard y en `/api/health`, con plantillas que también se parametrizan; nunca `$queryRawUnsafe`. React escapa el texto; el único `dangerouslySetInnerHTML` es el script fijo del tema, sin datos del usuario | `packages/db/src`, `apps/web/src/modules/*/server` | `apps/web/tests/e2e/security.spec.ts`: la búsqueda `' OR 1=1 --` se trata como texto |
| **MON-05** | Secretos | A02 Cryptographic Failures, A05 Security Misconfiguration | `.env` fuera de Git, `.env.example` sin valores reales; secretos solo en el servidor (sin `NEXT_PUBLIC_`); `passwordHash` nunca sale del módulo `auth` | `.env.example`, `.gitignore`, `apps/web/src/lib/env.ts`, `apps/web/src/modules/auth/server` | `git ls-files` solo muestra `.env.example`; `apps/web/tests/e2e/security.spec.ts`: `GET /api/users` sin hash |
| **MON-06** | Errores controlados | A05 Security Misconfiguration, A09 Security Logging and Monitoring Failures | `route()` responde `{ error, requestId }`; el detalle queda en el log con el mismo `requestId`, sin stack al cliente; `error.tsx` y `global-error.tsx` | `apps/web/src/lib/errors.ts`, `apps/web/src/app/error.tsx` | `apps/web/tests/errors.test.ts`, `apps/web/tests/server-errors.test.ts`: error inesperado → `500` genérico |
| **MON-07** | CORS, CSRF y cookies | A01 Broken Access Control, A05 Security Misconfiguration | Solo los orígenes de `ALLOWED_ORIGINS` leen la API desde otro sitio o abren el WebSocket; `proxy.ts` rechaza escrituras de otro origen; el webhook usa firma HMAC; cabeceras `X-Content-Type-Options`, `Referrer-Policy` y `X-Frame-Options` | `apps/web/src/proxy.ts`, `apps/web/next.config.ts`, `apps/realtime/src/server.ts`, `apps/web/src/app/api/webhooks/supplier/route.ts` | `apps/web/tests/unit/proxy.test.ts`, `apps/web/tests/e2e/security.spec.ts`, `apps/realtime/tests/server.test.ts`, `apps/web/tests/unit/webhook-signature.test.ts` |
| **MON-08** | Dependencias | A06 Vulnerable and Outdated Components | `pnpm audit` antes de cada entrega, con una decisión por hallazgo (IP-46) | `docs/security/vulnerability-review.md` | Salida de `pnpm audit` |

## Por qué está cubierto CSRF

Un ataque CSRF necesita que el navegador envíe la sesión en una petición creada por otro sitio. Hay tres barreras:

1. La cookie de sesión es `SameSite=Lax`: el navegador no la envía en un `POST`, `PATCH` o `DELETE` de otro sitio.
2. `proxy.ts` revisa la cabecera `Origin` en cada escritura a `/api` y responde `403` si el origen no es propio ni está en `ALLOWED_ORIGINS`.
3. Auth.js usa su propio token CSRF en sus endpoints de login y logout.

CORS no envía `Access-Control-Allow-Credentials`, así que otro sitio permitido solo puede leer datos públicos.

## Pruebas

1. **Unitarias/integración (Vitest)**: validación, formato de errores, firma HMAC y regla de
   stock insuficiente.
2. **E2E (Playwright)**: login, permisos 403 por rol, flujo de movimiento y alerta de stock bajo.
3. **Seguridad (`security.spec.ts`)**: cabeceras, CORS, cookie de sesión, inyección y hash de contraseña.

Las pruebas de seguridad solo se ejecutan en entornos propios (`localhost`, Neon de desarrollo y previews del equipo), nunca contra sistemas de terceros.
