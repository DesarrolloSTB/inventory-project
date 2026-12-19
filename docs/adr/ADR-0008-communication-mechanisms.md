# ADR-0008 — Communication mechanisms

[Jira IP-25](https://brunosapedro123.atlassian.net/browse/IP-25) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13074434)

## Status

PROPOSED — retrospective approval pending.

## Context

Unit 3 requires six distinct communication mechanisms with relevant cases; gRPC and SOAP may be standalone demos.

## Decision

Use REST as the main application API. Each other mechanism has a distinct role, documented in the [IP-11 contracts](../api-contracts/README.md).

| Mechanism | Use case | Location |
| --- | --- | --- |
| REST | CRUD for products, categories, suppliers, and users. List and create stock movements. Expose the public catalog and health check. | `apps/web/src/app/api/*` |
| WebSocket | Broadcast `movement.created` and `stock.low` to authenticated clients through Socket.IO. | `apps/realtime` |
| Webhook | Confirm a supplier delivery and create an idempotent IN movement. | `apps/web/src/app/api/webhooks/supplier` |
| GraphQL | Query `inventorySummary` and let ADMIN update `minStock`. | `apps/web/src/app/api/graphql` |
| gRPC | Request one SKU price per call from the pricing service for the inventory valuation demo. | `apps/grpc` and `apps/grpc/proto/inventory.proto` |
| SOAP | Demonstrate `GetExchangeRate` with an explicit WSDL. | `apps/soap` |

## Alternatives and consequences

A REST-only design cannot satisfy the six-mechanism requirement. Keep the gRPC and SOAP demos independently runnable to limit coupling.

Emit inventory events after commit. Authenticate Socket.IO clients, validate the webhook signature and timestamp, enforce GraphQL role checks, set gRPC deadlines, and disable external XML entities in SOAP. IP-11 defines the contracts. IP-38 through IP-43 cover implementation.
