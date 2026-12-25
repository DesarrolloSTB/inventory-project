import { MAX_INTEGER } from "@inventory/schemas";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMovement } from "@/modules/movements/server";

const PRODUCT_ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";

type StockUpdate = {
  where: { id: string; active: boolean; stock: { gte?: number; lte?: number } };
  data: { stock: { increment?: number; decrement?: number } };
};

/** One product in memory. `updateMany` applies the same condition as the SQL UPDATE. */
const db = vi.hoisted(() => {
  const product = { id: "", active: true, stock: 0 };
  const movements: unknown[] = [];
  const tx = {
    product: {
      updateMany: async ({ where, data }: StockUpdate) => {
        const { gte = -Infinity, lte = Infinity } = where.stock;
        const matches =
          where.id === product.id && where.active === product.active && product.stock >= gte && product.stock <= lte;
        if (matches) product.stock += (data.stock.increment ?? 0) - (data.stock.decrement ?? 0);
        return { count: matches ? 1 : 0 };
      },
      findUnique: async ({ where }: { where: { id: string } }) => (where.id === product.id ? { ...product } : null),
    },
    movement: {
      create: async ({ data }: { data: unknown }) => {
        movements.push(data);
        return data;
      },
    },
  };
  return { product, movements, tx };
});

vi.mock("@inventory/db", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
  prisma: { $transaction: (work: (tx: typeof db.tx) => unknown) => work(db.tx) },
}));

const move = (type: "IN" | "OUT", quantity: number, productId = PRODUCT_ID) =>
  createMovement({ productId, type, quantity }, "user-1");

describe("createMovement", () => {
  beforeEach(() => {
    Object.assign(db.product, { id: PRODUCT_ID, active: true, stock: 5 });
    db.movements.length = 0;
  });

  it("adds an IN, subtracts an OUT and saves who did it", async () => {
    await move("IN", 3);
    expect(db.product.stock).toBe(8);
    await move("OUT", 2);
    expect(db.product.stock).toBe(6);
    expect(db.movements).toEqual([
      expect.objectContaining({ type: "IN", quantity: 3, userId: "user-1" }),
      expect.objectContaining({ type: "OUT", quantity: 2, userId: "user-1" }),
    ]);
  });

  it("lets the stock reach zero, but never go below", async () => {
    await move("OUT", 5);
    expect(db.product.stock).toBe(0);
    await expect(move("OUT", 1)).rejects.toMatchObject({ status: 409, message: "Not enough stock: 0 available" });
    expect(db.product.stock).toBe(0);
    expect(db.movements).toHaveLength(1);
  });

  it("answers 409 when the product is not active or the stock would be too large", async () => {
    db.product.active = false;
    await expect(move("IN", 1)).rejects.toMatchObject({ status: 409, message: "The product is not active" });
    Object.assign(db.product, { active: true, stock: MAX_INTEGER });
    await expect(move("IN", 1)).rejects.toMatchObject({ status: 409, message: "The stock would be too large" });
    expect(db.movements).toHaveLength(0);
  });

  it("answers 404 when the product does not exist", async () => {
    await expect(move("OUT", 1, "11111111-1111-4111-8111-111111111111")).rejects.toMatchObject({ status: 404 });
  });
});
