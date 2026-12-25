import { describe, expect, it } from "vitest";
import { categoryPatchSchema, productQuerySchema } from "../src";

describe("productQuerySchema", () => {
  it("uses page 1 and 20 rows by default", () => {
    expect(productQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it("reads numbers and booleans from the text of the URL", () => {
    expect(productQuerySchema.parse({ page: "2", pageSize: "50", lowStock: "false" })).toEqual({
      page: 2,
      pageSize: 50,
      lowStock: false,
    });
  });

  it.each([{ page: "0" }, { pageSize: "101" }, { page: "abc" }, { categoryId: "1" }, { lowStock: "yes" }])(
    "rejects %o",
    (query) => {
      expect(productQuerySchema.safeParse(query).success).toBe(false);
    },
  );
});

describe("categoryPatchSchema", () => {
  it("needs at least one field", () => {
    expect(categoryPatchSchema.safeParse({}).success).toBe(false);
    expect(categoryPatchSchema.safeParse({ name: "Toys" }).success).toBe(true);
  });
});
