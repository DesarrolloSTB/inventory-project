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

Role changes and deactivation must invalidate or recheck stale session privileges. Test invalid login, logout, expired session, operator write rejection and direct endpoint access. IP-37 implements. Approval pending.
