import { expect, test } from "@playwright/test";

const ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";
const product = { sku: "E2E-NO-SESSION", name: "No session", price: "1.00", categoryId: ID, supplierId: ID };
const movement = { productId: ID, type: "IN", quantity: 1 };

test("private endpoints answer 401 without a session", async ({ request }) => {
  const answers = [
    await request.get("/api/products"),
    await request.post("/api/products", { data: product }),
    await request.post("/api/movements", { data: movement }),
    await request.post("/api/graphql", { data: { query: "{ inventorySummary { activeProducts } }" } }),
  ];
  for (const answer of answers) expect(answer.status(), answer.url()).toBe(401);
});

test("the catalog is public and shows only public fields", async ({ request }) => {
  const answer = await request.get("/api/public/products?pageSize=100");
  expect(answer.status()).toBe(200);
  const { items } = await answer.json();
  expect(items.length).toBeGreaterThan(0);
  for (const item of items) expect(Object.keys(item).sort()).toEqual(["id", "name", "price", "sku", "stock"]);
});
