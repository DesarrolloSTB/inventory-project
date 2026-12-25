import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("ADMIN creates, renames and deletes a category (RF-03)", async ({ page }) => {
  await signIn(page, "ADMIN");
  await page.goto("/categories");
  const name = `A-${randomUUID()}`; // the list is sorted by name, so it is on the first page

  await page.getByRole("button", { name: "New category" }).click();
  await page.getByLabel("Name").fill("Electronics");
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.locator("#category-name-error")).toHaveText("A category named Electronics already exists");
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByLabel("Name").fill(`${name}-2`);
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByRole("cell", { name: `${name}-2`, exact: true })).toBeVisible();

  await page.getByRole("button", { name: `Delete ${name}-2` }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("cell", { name: `${name}-2`, exact: true })).toBeHidden();
});

test("ADMIN creates a supplier, clears its phone and deletes it (RF-03)", async ({ page }) => {
  await signIn(page, "ADMIN");
  await page.goto("/suppliers");
  const name = `A-${randomUUID()}`;
  const row = page.getByRole("row").filter({ hasText: name });

  await page.getByRole("button", { name: "New supplier" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Phone").fill("0991234567");
  await page.getByRole("button", { name: "Save supplier" }).click();
  await expect(row).toContainText("0991234567");

  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await expect(page.getByLabel("Name")).toHaveValue(name);
  await page.getByLabel("Phone").fill("");
  await page.getByRole("button", { name: "Save supplier" }).click();
  await expect(row).not.toContainText("0991234567");

  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(row).toBeHidden();
});

for (const [path, name, message] of [
  ["categories", "Electronics", "This category has products and cannot be deleted."],
  ["suppliers", "TecnoAndes S.A.", "This supplier has products and cannot be deleted."],
] as const) {
  test(`${path}: a record with products is not deleted, and the dialog says why (409)`, async ({ page }) => {
    await signIn(page, "ADMIN");
    await page.goto(`/${path}`);
    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(message);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
  });
}

test("OPERATOR sees categories and suppliers without actions (RF-02)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  for (const [path, name] of [
    ["categories", "Electronics"],
    ["suppliers", "TecnoAndes S.A."],
  ] as const) {
    await page.goto(`/${path}`);
    await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(New|Edit|Delete)/ })).toHaveCount(0);
  }
});

test("OPERATOR registers movements: they are in the history and change the stock (RF-03)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const stock = async () => {
    const answer = await page.request.get("/api/products?q=SKU-010");
    return (await answer.json()).items[0].stock as number;
  };
  const before = await stock();
  await page.goto("/movements");

  async function register(type: "IN" | "OUT", quantity: number) {
    await page.getByRole("button", { name: "New movement" }).click();
    await page.getByLabel("Product").click();
    await page.getByRole("option", { name: /^SKU-010/ }).click();
    await page.getByRole("radio", { name: type }).check();
    await page.getByLabel("Quantity").fill(String(quantity));
    await page.getByRole("button", { name: "Register movement" }).click();
  }

  await register("OUT", before + 1);
  await expect(page.getByText(`Not enough stock: ${before} available`).first()).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(await stock()).toBe(before);

  const firstRow = page.getByRole("row").nth(1);
  await register("OUT", 2);
  await expect(firstRow).toContainText("SKU-010");
  await expect(firstRow).toContainText("-2");
  expect(await stock()).toBe(before - 2);

  await register("IN", 2); // leaves the stock as it was
  await expect(firstRow).toContainText("+2");
  expect(await stock()).toBe(before);
});
