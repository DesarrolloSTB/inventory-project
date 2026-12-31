import { describe, expect, it } from "vitest";
import { ApiError } from "../src/lib/api-client";
import { applyServerErrors } from "../src/lib/forms/server-errors";

function target(conflictField?: "sku" | "name") {
  const fieldErrors: Record<string, string> = {};
  let rootError: string | undefined;
  return {
    fieldErrors,
    get rootError() {
      return rootError;
    },
    target: {
      fields: ["sku", "name"] as const,
      conflictField,
      setFieldError: (field: string, message: string) => {
        fieldErrors[field] = message;
      },
      setRootError: (message: string) => {
        rootError = message;
      },
    },
  };
}

describe("applyServerErrors", () => {
  it("puts 400 field errors next to their fields", () => {
    const t = target();
    const error = new ApiError(400, "Validation failed", {
      fieldErrors: { sku: ["SKU is required", "other"], name: ["Name is required"] },
    });
    expect(applyServerErrors(error, t.target)).toBe("Validation failed");
    expect(t.fieldErrors).toEqual({ sku: "SKU is required", name: "Name is required" });
    expect(t.rootError).toBeUndefined();
  });

  it("sends unknown field keys to the form message", () => {
    const t = target();
    applyServerErrors(
      new ApiError(400, "Validation failed", { fieldErrors: { _root: ["Unrecognized key: stock"] } }),
      t.target,
    );
    expect(t.rootError).toBe("Unrecognized key: stock");
  });

  it("shows a 409 next to the conflict field", () => {
    const t = target("sku");
    applyServerErrors(new ApiError(409, "A product with SKU A-1 already exists"), t.target);
    expect(t.fieldErrors).toEqual({ sku: "A product with SKU A-1 already exists" });
    expect(t.rootError).toBeUndefined();
  });

  it("shows a 409 as a form message when there is no conflict field", () => {
    const t = target();
    applyServerErrors(new ApiError(409, "Conflict"), t.target);
    expect(t.rootError).toBe("Conflict");
  });

  it("handles network errors", () => {
    const t = target();
    const message = applyServerErrors(new TypeError("Failed to fetch"), t.target);
    expect(message).toBe("Could not reach the server. Try again.");
    expect(t.rootError).toBe(message);
  });
});
