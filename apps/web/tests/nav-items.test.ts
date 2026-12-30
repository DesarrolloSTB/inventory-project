import { describe, expect, it } from "vitest";
import {
  getNavItemsForRole,
  isActivePath,
} from "../src/components/layout/nav-items";

describe("getNavItemsForRole", () => {
  it("shows Users to ADMIN", () => {
    const labels = getNavItemsForRole("ADMIN").map((item) => item.label);
    expect(labels).toContain("Users");
  });

  it("hides Users from OPERATOR (IP-37)", () => {
    const labels = getNavItemsForRole("OPERATOR").map((item) => item.label);
    expect(labels).not.toContain("Users");
    expect(labels).toEqual([
      "Dashboard",
      "Products",
      "Movements",
      "Categories",
      "Suppliers",
      "Assistant",
    ]);
  });
});

describe("isActivePath", () => {
  it("matches the route and its children only", () => {
    expect(isActivePath("/products", "/products")).toBe(true);
    expect(isActivePath("/products/42", "/products")).toBe(true);
    expect(isActivePath("/products-old", "/products")).toBe(false);
  });
});
