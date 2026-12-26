# Inventory WebSocket events

The inventory client listens for `movement.created` and `stock.low` through Socket.IO (IP-39, `apps/realtime`, port 4001). Require an authenticated session and an allowed origin. The server broadcasts events and clients refetch authoritative data. After reconnecting with backoff, refetch the current inventory. Each message carries `{ type, occurredAt, data }`. The following array shows two separate messages.

```json
[
  {
    "type": "movement.created",
    "occurredAt": "2026-12-02T12:00:00Z",
    "data": {
      "movementId": "22222222-2222-4222-8222-222222222222",
      "productId": "11111111-1111-4111-8111-111111111111",
      "movementType": "OUT",
      "quantity": 2,
      "stock": 3
    }
  },
  {
    "type": "stock.low",
    "occurredAt": "2026-12-02T12:00:00Z",
    "data": {
      "productId": "11111111-1111-4111-8111-111111111111",
      "sku": "SKU-001",
      "name": "USB-C cable",
      "stock": 3,
      "minStock": 3
    }
  }
]
```

Every saved movement sends `movement.created`, also a delivery of the [supplier webhook](./webhook-supplier.md). The client refetches the product list, the movement history and the dashboard. `stock.low` comes right after it when the stock crosses the minimum, and the client shows an alert with the SKU and the name. Broadcasts contain inventory data only.

For a movement, the threshold crossing is `previousStock > minStock && stock <= minStock`. Process events after commit and refetch server state on reconnect. The schemas are in `packages/schemas/src/realtime.ts`.

## Connection

1. The browser asks the web app for a token: `GET /api/realtime/token` answers `{ "token": "..." }`, or 401 without a session.
2. It connects to `REALTIME_URL` and sends the token in the `auth` field of Socket.IO. The service rejects a wrong or expired token with `Sign in to continue`, and any origin that is not in `ALLOWED_ORIGINS`.
3. The token lasts 60 seconds, so each connection asks for a new one. The service ends every connection after 15 minutes and the browser connects again. A deactivated user cannot get a new token.

The session cookie is not enough: in the cloud the service has another domain and does not receive it.

The token is `<expiry in Unix seconds>.<signature>`. The signature is the hex HMAC-SHA256 of `socket.<expiry>` with `REALTIME_INTERNAL_SECRET`. Example with the secret `change-me`:

```text
1796212800.fecee6631b440e1e61bcb15c66dbaab1c61e12b6aaae1291f013faa61d9ed020
```

## Internal endpoint

After the commit, the web server calls `POST /events` with `Authorization: Bearer <REALTIME_INTERNAL_SECRET>`. The body is the array of messages of one movement. The browser never calls it.

| HTTP status | Meaning |
| --- | --- |
| 204 | Sent to the connected browsers. |
| 400 | The body does not follow the schemas. |
| 401 | Missing or wrong secret. |
| 413 | The body is larger than 10 KB. |

The call runs after the answer to the user and never changes it. If the service is down, the movement is saved, the server log shows a warning and the open pages do not refresh by themselves. `GET /health` answers `{ "status": "ok" }`.

## Configuration

| Variable | Used by | Use |
| --- | --- | --- |
| `REALTIME_URL` | Web app | Address of the service, for the browser and for the web server. Without it there are no live alerts. |
| `REALTIME_INTERNAL_SECRET` | Both | Shared secret. It must have the same value in both. |
| `ALLOWED_ORIGINS` | Both | Origins of the web app, separated by commas. |
| `PORT` | Service | Optional, 4001 by default. Render sets it. |

## Try it

1. Run `pnpm dev` and sign in with two browsers (or one normal and one private window).
2. Leave one in `/dashboard`.
3. In the other, register an OUT that leaves a product at its minimum. With the seed: 2 units of `SKU-004`.

The first browser shows the alert and its numbers change without a reload.
