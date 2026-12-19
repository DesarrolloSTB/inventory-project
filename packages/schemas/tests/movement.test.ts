import { describe, expect, it } from "vitest";
import { movementInputSchema, toFieldErrors } from "../src";

const valid = {
  productId: "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b",
  type: "IN" as const,
  quantity: 10,
  reason: "Supplier delivery",
};

function errorsFor(input: unknown) {
  const result = movementInputSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

describe("movementInputSchema", () => {
  it.each(["IN", "OUT"] as const)("accepts a valid %s movement", (type) => {
    expect(movementInputSchema.parse({ ...valid, type })).toEqual({ ...valid, type });
  });

  it("accepts a movement without a reason, or with null", () => {
    const { reason, ...rest } = valid;
    void reason;
    expect(movementInputSchema.safeParse(rest).success).toBe(true);
    expect(movementInputSchema.safeParse({ ...rest, reason: null }).success).toBe(true);
  });

  it("rejects a type other than IN or OUT", () => {
    expect(errorsFor({ ...valid, type: "ADJUST" }).type).toEqual(["Choose IN or OUT"]);
  });

  it.each([0, -3])("rejects quantity %s", (quantity) => {
    expect(errorsFor({ ...valid, quantity }).quantity).toEqual(["Quantity must be at least 1"]);
  });

  it("rejects decimal or missing quantities", () => {
    expect(errorsFor({ ...valid, quantity: 2.5 }).quantity).toEqual(["Enter a whole number"]);
    expect(errorsFor({ ...valid, quantity: Number.NaN }).quantity).toEqual([
      "Enter a whole number",
    ]);
  });

  it("rejects a missing product", () => {
    expect(errorsFor({ ...valid, productId: "" }).productId).toEqual(["Select a product"]);
  });

  it("rejects a blank or too long reason", () => {
    expect(errorsFor({ ...valid, reason: "   " }).reason).toEqual(["Reason cannot be blank"]);
    expect(errorsFor({ ...valid, reason: "x".repeat(501) }).reason).toBeDefined();
  });

  it("rejects unknown fields such as userId (taken from the session)", () => {
    expect(movementInputSchema.safeParse({ ...valid, userId: "x" }).success).toBe(false);
  });
});
