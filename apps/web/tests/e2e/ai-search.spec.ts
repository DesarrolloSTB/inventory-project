import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("the smart search fills the filters, and the user can change them (Unit 5)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  await page.goto("/products");
  const search = async (text: string) => {
    await page.getByLabel("Describe what you are looking for").fill(text);
    await page.getByRole("button", { name: "Smart search" }).click();
  };
  const q = page.getByLabel("Search name or SKU");
  const category = page.getByRole("combobox", { name: "Category" });
  const lowStock = page.getByLabel("Low stock only");

  await search("low stock office supplies");
  await expect(category).toHaveText("Office supplies");
  await expect(lowStock).toBeChecked();
  await expect(q).toHaveValue("");
  await expect(page.locator("tbody tr", { hasText: "SKU-012" })).toBeVisible();

  await search("wireless mouse");
  await expect(q).toHaveValue("wireless mouse");
  await expect(category).toHaveText("All categories");
  await expect(lowStock).not.toBeChecked();
  await expect(page.locator("tbody tr")).toHaveCount(1);

  await q.fill("keyboard");
  await expect(page.locator("tbody tr", { hasText: "SKU-003" })).toBeVisible();
});
