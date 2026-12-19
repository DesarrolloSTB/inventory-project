# Supplier delivery webhook

POST /api/webhooks/supplier. Headers: X-Webhook-Timestamp (Unix seconds), X-Webhook-Signature (hex HMAC-SHA256 of timestamp + "." + raw body, using SUPPLIER_WEBHOOK_SECRET). Compare in constant time; reject invalid signature or timestamps more than 300 seconds from server time. Validate body after signature. Example:

```json
{
  "eventId": "supplier-delivery-001",
  "type": "delivery.confirmed",
  "productId": "11111111-1111-4111-8111-111111111111",
  "quantity": 10
}
```

## Processing and responses

Validate a positive integer quantity and confirm the product belongs to the configured supplier. Attribute the movement to the dedicated service user. Store the event ID as the unique movement `externalId`. Create the movement and increment stock in one transaction. Emit WebSocket events after a successful commit for a new movement.

| HTTP status | Response |
| --- | --- |
| 201 | New movement created. Return `{ movementId, stock }`. |
| 200 | Identical retry. Return the original `movementId` and current stock. |
| 400 | Malformed request or invalid payload. |
| 401 | Missing or invalid signature, or timestamp outside the permitted window. |
| 403 | Supplier is unauthorized for the product. |
| 404 | Product is missing. |
| 409 | The event ID already exists with a different product or quantity, or the product is inactive. |

Error bodies use `{ "error": "...", "requestId": "..." }`.
