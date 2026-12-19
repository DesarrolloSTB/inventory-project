# ADR-0003 — PostgreSQL and Prisma

[Jira IP-20](https://brunosapedro123.atlassian.net/browse/IP-20) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13598737)

## Status

PROPOSED — acceptance requires Sprint 1 retrospective.

## Context

RF-09 requires durable storage; SEG-04 (called MON-04 in Jira) requires injection prevention. Five related entities and stock consistency need transactions.

## Decision

Use PostgreSQL 16 in Docker for local development and Neon for cloud hosting. Use Prisma ORM with versioned migrations and a reproducible seed. Configure the connection through `DATABASE_URL` and keep real credentials out of Git.

Use typed Prisma operations in request handlers. In one `prisma.$transaction`, update stock and insert the IN or OUT movement. For OUT, decrement only if the product is active and its current stock covers the requested quantity. Emit inventory events after commit.

## Alternatives

Drizzle: viable SQL-oriented ORM, but chosen Prisma schema/migrations reduce coordination overhead. MongoDB: supports transactions but relational integrity and joins suit this model more directly in PostgreSQL.

## Consequences

Use the foreign keys and decimal prices defined in [IP-9](../architecture/data-model.md). IP-36 supplies migrations and the seed. At implementation time, verify that competing OUT requests cannot oversell and that a failed movement insert rolls back the stock update.
