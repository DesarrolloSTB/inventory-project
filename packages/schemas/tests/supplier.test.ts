import { describe, expect, it } from "vitest";
import { supplierInputSchema, toFieldErrors } from "../src";

function errorsFor(input: unknown) {
  const result = supplierInputSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

describe("supplierInputSchema", () => {
  it("accepts a supplier with only a name, and trims it", () => {
    expect(supplierInputSchema.parse({ name: "  TecnoAndes  " })).toEqual({ name: "TecnoAndes" });
  });

  it("accepts all the fields and keeps the zero of the RUC", () => {
    const supplier = { name: "TecnoAndes", email: "ventas@ta.example", phone: "0991234567", ruc: "0990012345001" };
    expect(supplierInputSchema.parse(supplier)).toEqual(supplier);
  });

  it("rejects a blank name and a wrong email", () => {
    expect(errorsFor({ name: " ", email: "ventas@" })).toEqual({
      name: ["Name is required"],
      email: ["Enter a valid email, e.g. sales@company.com"],
    });
  });

  it("rejects unknown fields", () => {
    expect(supplierInputSchema.safeParse({ name: "TecnoAndes", id: "1" }).success).toBe(false);
  });
});
