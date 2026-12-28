# InventoryWeb API contracts

[Jira IP-11](https://brunosapedro123.atlassian.net/browse/IP-11) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13467679)

- [REST](./openapi.yaml) uses UUIDs, ISO 8601 timestamps in UTC and decimal strings for USD. The product list searches name or SKU and supports pagination, category and low-stock filters. The public catalog returns active products.
- [GraphQL](./schema.graphql) runs at `POST /api/graphql`. Both roles can query `inventorySummary` using the [dashboard definitions](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13434882). ADMIN can update a product threshold with a nonnegative integer. Error responses use `extensions.code` and `extensions.requestId`. Use HTTP 400 for malformed requests and 401 for absent sessions. A valid request with a resolver-level role denial returns HTTP 200 with `extensions.code = "FORBIDDEN"`. Other failures use the HTTP status of REST: 400 `BAD_USER_INPUT` with `extensions.fieldErrors`, 404 `NOT_FOUND` and 500 `INTERNAL_SERVER_ERROR`. GraphiQL opens at `/api/graphql` in development only.
- [gRPC](./inventory.proto) uses one `GetPrice` call per SKU with a two-second deadline. The stock client can repeat that call to value a list of items. Prices are integer cents in USD. Return `INVALID_ARGUMENT` for blank SKUs, `NOT_FOUND` for unknown SKUs and `UNAVAILABLE` when pricing is unavailable.
- [SOAP](./exchange-rate.md), [supplier webhook](./webhook-supplier.md) and [WebSocket events](./websocket-events.md) define their messages and error behavior.

Protected operations require the Auth.js session and server-side role checks. Return `{ error, requestId }` for REST failures. A 400 response may include a `fieldErrors` map with arrays of messages keyed by field. REST movements adjust stock and record the movement in one transaction.
