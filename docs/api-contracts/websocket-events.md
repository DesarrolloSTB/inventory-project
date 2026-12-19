# Inventory WebSocket events

The inventory client listens for `movement.created` and `stock.low` through Socket.IO (IP-39). Require an authenticated session and an allowed origin. The server broadcasts events and clients refetch authoritative data. After reconnecting with backoff, refetch the current inventory. Each message carries `{ type, occurredAt, data }`. The following array shows two separate messages.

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
      "stock": 3,
      "minStock": 3
    }
  }
]
```

`movement.created` invalidates the product list, movement history, and dashboard. `stock.low` invalidates the low-stock summary. Broadcasts contain inventory data only.

For a movement, the threshold crossing is `previousStock > minStock && stock <= minStock`. Process events after commit and refetch server state on reconnect.
