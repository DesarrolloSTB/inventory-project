// Plays the role of the supplier: signs a delivery and sends it (IP-40).
//   pnpm webhook:send SKU-001 10              new delivery: 201
//   pnpm webhook:send SKU-001 10 my-event     run it twice: 201 and then 200, same stock
//   pnpm webhook:send SKU-001 10 --tamper     changes the body after signing: 401
import { createHmac, randomUUID } from "node:crypto";

const args = process.argv.slice(2);
const tamper = args.includes("--tamper");
const [sku = "SKU-001", quantity = "10", eventId = randomUUID()] = args.filter((arg) => arg !== "--tamper");
const baseUrl = process.env.WEB_URL ?? "http://localhost:3000";
const secret = process.env.SUPPLIER_WEBHOOK_SECRET;
if (!secret) throw new Error("SUPPLIER_WEBHOOK_SECRET is missing: copy .env.example to .env and set it");

const catalog = await fetch(`${baseUrl}/api/public/products?pageSize=100`);
if (!catalog.ok) throw new Error(`The catalog answered ${catalog.status}. Is the database running?`);
const { items } = (await catalog.json()) as { items: { id: string; sku: string; stock: number }[] };
const product = items.find((item) => item.sku === sku);
if (!product) throw new Error(`There is no active product with SKU ${sku}`);

const event = { eventId, type: "delivery.confirmed", productId: product.id, quantity: Number(quantity) };
const signedBody = JSON.stringify(event);
const timestamp = Math.floor(Date.now() / 1000).toString();
const signature = createHmac("sha256", secret).update(`${timestamp}.${signedBody}`).digest("hex");

const response = await fetch(`${baseUrl}/api/webhooks/supplier`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Webhook-Timestamp": timestamp,
    "X-Webhook-Signature": signature,
  },
  body: tamper ? JSON.stringify({ ...event, quantity: event.quantity + 1 }) : signedBody,
});
console.log(`${sku}: stock before ${product.stock}`);
console.log(`${response.status} ${await response.text()}`);
