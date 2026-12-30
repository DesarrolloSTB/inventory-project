import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { sign } from "@/lib/webhook-signature";

/** Finds a product of the seed in the public catalog. */
async function findProduct(request: APIRequestContext, sku: string) {
  const answer = await request.get("/api/public/products?pageSize=100");
  const { items } = (await answer.json()) as { items: { id: string; sku: string; stock: number }[] };
  const product = items.find((item) => item.sku === sku);
  if (!product) throw new Error(`${sku} is not in the catalog: run pnpm db:seed`);
  return product;
}

/** Sends a delivery like the supplier does. `sentBody` changes the body after signing it. */
function deliver(request: APIRequestContext, event: object, sentBody = JSON.stringify(event)) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = sign(process.env.SUPPLIER_WEBHOOK_SECRET ?? "", timestamp, Buffer.from(JSON.stringify(event)));
  return request.post("/api/webhooks/supplier", {
    headers: {
      "Content-Type": "application/json",
      "X-Webhook-Timestamp": timestamp,
      "X-Webhook-Signature": signature.toString("hex"),
    },
    data: Buffer.from(sentBody),
  });
}

test("a signed delivery adds stock only once", async ({ request }) => {
  const { id, stock } = await findProduct(request, "SKU-001");
  const event = { eventId: `e2e-${randomUUID()}`, type: "delivery.confirmed", productId: id, quantity: 2 };

  const first = await deliver(request, event);
  expect(first.status()).toBe(201);
  const saved = await first.json();
  expect(saved.stock).toBe(stock + 2);

  const retry = await deliver(request, event);
  expect(retry.status()).toBe(200);
  expect(await retry.json()).toEqual(saved);
  expect((await findProduct(request, "SKU-001")).stock).toBe(stock + 2);
});

test("a body changed after signing answers 401 and changes nothing", async ({ request }) => {
  const { id, stock } = await findProduct(request, "SKU-001");
  const event = { eventId: `e2e-${randomUUID()}`, type: "delivery.confirmed", productId: id, quantity: 2 };

  const answer = await deliver(request, event, JSON.stringify({ ...event, quantity: 200 }));
  expect(answer.status()).toBe(401);
  expect((await findProduct(request, "SKU-001")).stock).toBe(stock);
});

test("a product of another supplier answers 403", async ({ request }) => {
  const { id } = await findProduct(request, "SKU-007");
  const event = { eventId: `e2e-${randomUUID()}`, type: "delivery.confirmed", productId: id, quantity: 2 };
  expect((await deliver(request, event)).status()).toBe(403);
});
