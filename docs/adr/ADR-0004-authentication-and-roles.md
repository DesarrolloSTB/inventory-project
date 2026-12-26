# ADR-0004 — Authentication and roles

[Jira IP-21](https://brunosapedro123.atlassian.net/browse/IP-21) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13729793)

## Status

PROPOSED — retrospective approval pending.

## Context

RF-01, RF-02, SEG-02/03 (MON-02/03 in Jira): secure session and at least two different roles.

## Decision

Use the Auth.js Credentials provider and bcrypt password hashes. Use the Auth.js JWT session strategy with HttpOnly, SameSite=Lax cookies and Secure cookies over HTTPS. Store the Auth.js secret in the environment.

- ADMIN manages inventory master data and users. ADMIN can also register stock movements.
- OPERATOR reads inventory and registers stock movements.
- The public catalog and health routes are available without a session.

Enforce permissions on the server. Return 401 for a missing or invalid session and 403 when an authenticated user lacks permission. Verify the user's current role and active status before granting access. Return a generic message for invalid credentials, rate-limit sign-in, and enforce origin or CSRF controls for cookie-authenticated writes.

## Alternatives

Clerk: external managed identity, less local implementation evidence. Handwritten JWT auth: avoid bespoke token/session security.

## Consequences

Role changes and deactivation must invalidate or recheck stale session privileges. Test invalid login, logout, expired session, operator write rejection and direct endpoint access. Approval pending.

## Implementation (IP-37)

| Part | Where | What it does |
| --- | --- | --- |
| Sign-in | `apps/web/src/auth.ts`, `/login` | Auth.js Credentials with bcrypt (12 rounds). The session lasts 8 hours and carries the user id and role |
| First filter | `apps/web/src/proxy.ts` | Private pages without a session go to `/login`. Writes to `/api` from another origin answer 403 |
| Permissions | `apps/web/src/lib/authz.ts` | `requireRole()` reads the user from the database in every request: 401 without an active user, 403 for another role |
| Users | `/users`, `/api/users` | ADMIN lists, creates, edits and deactivates users. Admins cannot remove their own access, so the last one is never locked out |

- A role change or a deactivation works at once, also in sessions that are already open.
- Only sign-in and sign-out write the session cookie; the proxy only reads it. An answer that arrives after sign-out cannot open the session again. The 8 hours count from the sign-in.
- Wrong email, wrong password and inactive user get the same message and take the same time.
- After 5 attempts for one email in a minute, sign-in is blocked for the rest of that minute, also with the correct password. The count is in the memory of the server, so several instances would need a shared store.

Limits accepted for this project: signing out deletes the cookie, but a copy of that cookie taken before would still work until it expires or the user is deactivated. A new password does not close the sessions that are open.
