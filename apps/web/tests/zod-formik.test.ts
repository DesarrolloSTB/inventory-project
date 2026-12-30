import { describe, expect, it } from "vitest";
import { supplierInputSchema } from "@inventory/schemas";
import { zodValidate } from "../src/lib/forms/zod-formik";

const validate = zodValidate(supplierInputSchema);

describe("zodValidate", () => {
  it("returns no errors for valid values", () => {
    expect(validate({ name: "TecnoAndes" })).toEqual({});
  });

  it("returns one message per invalid field", () => {
    expect(validate({ name: "", email: "nope" })).toEqual({
      name: "Name is required",
      email: "Enter a valid email, e.g. sales@company.com",
    });
  });
});
