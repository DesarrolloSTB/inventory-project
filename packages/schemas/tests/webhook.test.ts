import { describe, expect, it } from "vitest";
import { supplierDeliverySchema } from "../src";

const delivery = {
  eventId: "delivery-1",
  type: "delivery.confirmed",
  productId: "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a",
  quantity: 10,
};

describe("supplierDeliverySchema", () => {
  it("accepts a confirmed delivery", () => {
    expect(supplierDeliverySchema.parse(delivery)).toEqual(delivery);
  });

  it("rejects a blank event, another type, a wrong quantity and unknown fields", () => {
    const wrong = [{ eventId: " " }, { type: "delivery.cancelled" }, { quantity: 0 }, { quantity: 1.5 }, { stock: 99 }];
    for (const change of wrong) {
      expect(supplierDeliverySchema.safeParse({ ...delivery, ...change }).success).toBe(false);
    }
  });
});
