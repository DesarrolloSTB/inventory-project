import { describe, expect, it, vi } from "vitest";
import { createMovement } from "../src/modules/movements/api";
import { createProduct } from "../src/modules/products/api";
import { MOCK_CATEGORIES, MOCK_PRODUCTS, MOCK_SUPPLIERS } from "../src/lib/mock-catalog";

vi.mock("../src/lib/mock-catalog", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/lib/mock-catalog")>();
  return { ...original, delay: () => Promise.resolve() };
});

const product = {
  sku: "NEW-1",
  name: "Keyboard",
  price: "30.00",
  minStock: 2,
  categoryId: MOCK_CATEGORIES[0]!.value,
  supplierId: MOCK_SUPPLIERS[0]!.value,
};

describe("mock product API (until IP-38)", () => {
  it("creates a product with stock 0", async () => {
    const created = await createProduct(product);
    expect(created).toMatchObject({ sku: "NEW-1", stock: 0, active: true });
  });

  it("answers 409 for a duplicate SKU", async () => {
    await expect(createProduct({ ...product, sku: "sku-001" })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("answers 400 with field errors, like the server (MON-01)", async () => {
    await expect(createProduct({ ...product, price: "abc" })).rejects.toMatchObject({
      status: 400,
      fieldErrors: { price: [expect.any(String)] },
    });
  });
});

describe("mock movement API (until IP-38)", () => {
  const mouse = MOCK_PRODUCTS.find((p) => p.sku === "SKU-002")!;

  it("answers 409 when an OUT is larger than the stock", async () => {
    await expect(
      createMovement({ productId: mouse.id, type: "OUT", quantity: mouse.stock + 1 }),
    ).rejects.toMatchObject({ status: 409, message: `Not enough stock: ${mouse.stock} available` });
  });

  it("updates the stock for IN and OUT", async () => {
    const before = mouse.stock;
    await createMovement({ productId: mouse.id, type: "IN", quantity: 5, reason: "Delivery" });
    await createMovement({ productId: mouse.id, type: "OUT", quantity: 2 });
    expect(mouse.stock).toBe(before + 3);
  });
});
