import { describe, expect, it } from "vitest";
import { productInputSchema, productPatchSchema, toFieldErrors } from "../src";

const valid = {
  sku: "SKU-001",
  name: "USB cable",
  price: "12.50",
  minStock: 5,
  categoryId: "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b",
  supplierId: "7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d",
};

function errorsFor(input: unknown) {
  const result = productInputSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

describe("productInputSchema", () => {
  it("accepts a valid product", () => {
    expect(productInputSchema.parse(valid)).toEqual(valid);
  });

  it("accepts a product without the optional fields", () => {
    const { minStock, ...rest } = valid;
    void minStock;
    expect(productInputSchema.safeParse(rest).success).toBe(true);
  });

  it("trims text fields", () => {
    const parsed = productInputSchema.parse({ ...valid, sku: "  SKU-9 ", name: " Mouse " });
    expect(parsed.sku).toBe("SKU-9");
    expect(parsed.name).toBe("Mouse");
  });

  it("rejects blank sku and name", () => {
    const errors = errorsFor({ ...valid, sku: "   ", name: "" });
    expect(errors.sku).toEqual(["SKU is required"]);
    expect(errors.name).toEqual(["Name is required"]);
  });

  it.each(["-1", "abc", "1.234", "12345678901", "1,50"])("rejects price %s", (price) => {
    expect(errorsFor({ ...valid, price }).price).toBeDefined();
  });

  it.each(["0", "10", "9999999999.99", "0.5"])("accepts price %s", (price) => {
    expect(productInputSchema.safeParse({ ...valid, price }).success).toBe(true);
  });

  it("rejects negative, decimal or missing minimum stock values", () => {
    expect(errorsFor({ ...valid, minStock: -1 }).minStock).toEqual([
      "Minimum stock cannot be negative",
    ]);
    expect(errorsFor({ ...valid, minStock: 1.5 }).minStock).toEqual(["Enter a whole number"]);
    expect(errorsFor({ ...valid, minStock: Number.NaN }).minStock).toEqual([
      "Enter a whole number",
    ]);
  });

  it("rejects ids that are not UUIDs", () => {
    const errors = errorsFor({ ...valid, categoryId: "", supplierId: "42" });
    expect(errors.categoryId).toEqual(["Select a category"]);
    expect(errors.supplierId).toEqual(["Select a supplier"]);
  });

  it("rejects unknown fields such as stock (additionalProperties: false)", () => {
    const result = productInputSchema.safeParse({ ...valid, stock: 10 });
    expect(result.success).toBe(false);
  });
});

describe("productPatchSchema", () => {
  it("accepts a single field", () => {
    expect(productPatchSchema.safeParse({ name: "New name" }).success).toBe(true);
  });

  it("rejects an empty body", () => {
    expect(productPatchSchema.safeParse({}).success).toBe(false);
  });
});
