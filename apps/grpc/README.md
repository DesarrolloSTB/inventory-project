# gRPC demo

Two independent processes that talk with Protocol Buffers (IP-42, ADR-0008):

- `pricing-service` (server) knows the price of each SKU.
- `stock-service` (client) knows the stock, asks one price per SKU and calculates the inventory value.

The contract is `proto/inventory.proto`, a copy of `docs/api-contracts/inventory.proto` (a test checks that both are equal).
The data is fixed in the code, with the same SKUs and prices as the demo seed: this demo does not need the database.

## Run

```bash
pnpm grpc:server   # terminal 1
pnpm grpc:client   # terminal 2
```

`PRICING_ADDRESS` changes the server that the client calls (default `localhost:50051`).

## Errors

| Case | gRPC status |
| --- | --- |
| Blank SKU | `INVALID_ARGUMENT` |
| Unknown SKU | `NOT_FOUND` |
| Server stopped | `UNAVAILABLE` |
| No answer in 2 seconds | `DEADLINE_EXCEEDED` |
