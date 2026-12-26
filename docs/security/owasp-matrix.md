# Matriz OWASP (MON-01 .. MON-08)

Controles mínimos y cómo se verifican. Solo dos roles: `ADMIN` y `OPERATOR`.

| ID | Control | Implementación | Ubicación | Prueba |
|---|---|---|---|---|
| **MON-01** | Validación en servidor | Esquemas Zod en cada Route Handler, resolver GraphQL y webhook; rechazo de campos extra y cantidades ≤ 0 | `packages/schemas/*`, `apps/web/src/app/api/**/route.ts` | Vitest: payload inválido → `400` sin escribir en BD |
| **MON-02** | Autenticación | Auth.js Credentials, bcrypt (12 rondas), cookie `httpOnly; SameSite=Lax; Secure` en producción, rate limit de 5 intentos/min en login | `apps/web/src/auth.ts`, `apps/web/src/app/api/auth/[...nextauth]/route.ts` | `apps/web/tests/unit/login.test.ts`: mensaje genérico y 6.º intento bloqueado; `passwordHash` nunca en respuestas |
| **MON-03** | Autorización en servidor | `requireRole("ADMIN")` en cada mutación de catálogo/usuarios; lectura para ambos roles; la UI solo oculta botones | `apps/web/src/lib/authz.ts`, handlers | `apps/web/tests/unit/authz.test.ts`: OPERATOR `POST /api/products` y `GET /api/users` → `403` |
| **MON-04** | Inyección | Solo Prisma parametrizado; sin `$queryRawUnsafe`; React escapa por defecto; sin `dangerouslySetInnerHTML` | `apps/web/src/lib/db.ts`, `packages/db/prisma` | Búsqueda con `' OR 1=1 --` y `<script>` se trata como texto |
| **MON-05** | Secretos | `.env` fuera de Git, `.env.example` sin valores reales; secretos solo en servidor (sin `NEXT_PUBLIC_`) | `.env.example`, `.gitignore`, `apps/web/src/lib/env.ts` | `git ls-files` sin `.env`; bundle cliente sin `DATABASE_URL` ni `WEBHOOK_SECRET` |
| **MON-06** | Errores controlados | `apiError()` responde `{ error: { code, message, requestId } }`; log interno con `requestId`, sin stack al cliente; `error.tsx` y `global-error.tsx` | `apps/web/src/lib/errors.ts`, `apps/web/src/app/error.tsx` | Test: error simulado → `500` genérico sin `stack` ni SQL |
| **MON-07** | CORS, CSRF y cookies | Origen permitido explícito en API y Socket.IO; cookies `SameSite`; `proxy.ts` verifica `Origin` en cada escritura a `/api`; el webhook usa firma HMAC | `apps/web/src/proxy.ts`, `apps/realtime/src/server.ts`, `apps/web/src/app/api/webhooks/supplier/route.ts` | `Origin: https://evil.example` bloqueado; webhook sin HMAC → `401` |
| **MON-08** | Dependencias | `pnpm audit --audit-level=high` documentado y ejecutado antes de entregar | `docs/security/vulnerability-review.md` | Salida de `pnpm audit` sin altas/críticas sin mitigar |

## Pruebas

1. **Unitarias/integración (Vitest)**: validación, formato de errores, firma HMAC y regla de
   stock insuficiente.
2. **E2E (Playwright)**: login, permisos 403 por rol, flujo de movimiento y alerta de stock bajo.
3. **Manual (local)**: cabeceras con `curl -I`, CORS desde un origen no permitido, cookie
   `httpOnly` en DevTools.

Solo se prueban entornos propios (`localhost`, Neon de desarrollo y previews del equipo).
