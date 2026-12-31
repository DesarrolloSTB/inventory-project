import { describe, expect, it } from "vitest";
import { z } from "zod";
import { apiErrorSchema, toFieldErrors } from "../src";

describe("toFieldErrors", () => {
  it("groups messages by field path", () => {
    const schema = z.object({ a: z.string().min(2, "too short").regex(/x/, "needs x") });
    const result = schema.safeParse({ a: "b" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error)).toEqual({ a: ["too short", "needs x"] });
    }
  });

  it("puts errors without a path under _root", () => {
    const result = z.strictObject({}).safeParse({ extra: 1 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(toFieldErrors(result.error))).toEqual(["_root"]);
    }
  });
});

describe("apiErrorSchema", () => {
  it("parses the REST error body with field errors", () => {
    const body = { error: "Validation failed", requestId: "r1", fieldErrors: { sku: ["Taken"] } };
    expect(apiErrorSchema.parse(body)).toEqual(body);
  });
});
