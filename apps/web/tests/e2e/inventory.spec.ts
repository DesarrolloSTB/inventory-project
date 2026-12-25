import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/** Signs in with a demo user of the seed. The passwords are in .env. */
async function signIn(page: Page, role: "ADMIN" | "OPERATOR") {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${role.toLowerCase()}@inventory.example`);
  await page.getByLabel("Password").fill(process.env[`SEED_${role}_PASSWORD`] ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

const row = (page: Page, text: string) => page.locator("tbody tr", { hasText: text });

/** Fills the movement form and sends it. */
async function registerMovement(page: Page, sku: string, type: "IN" | "OUT", quantity: number) {
  await page.getByLabel("Product").click();
  await page.getByRole("option", { name: sku }).click();
  await page.getByRole("radio", { name: type }).check();
  await page.getByLabel("Quantity").fill(String(quantity));
  await page.getByRole("button", { name: "Register movement" }).click();
}

/** A number of the dashboard cards. */
async function indicator(page: Page, title: string) {
  const card = page.getByRole("region", { name: "Indicators" }).locator("[data-slot=card]", { hasText: title });
  return Number((await card.getByRole("paragraph").innerText()).replace(/[$,]/g, ""));
}

test("ADMIN creates a supplier and a product, finds it, edits it and deletes it (RF-03, RF-04, RF-05)", async ({ page }) => {
  const sku = `E2E-${randomUUID().slice(0, 8)}`;
  await signIn(page, "ADMIN");

  await page.goto("/suppliers/new");
  await page.getByLabel("Name").fill(`Supplier ${sku}`);
  const answer = page.waitForResponse((response) => response.url().endsWith("/api/suppliers"));
  await page.getByRole("button", { name: "Save supplier" }).click();
  const supplier = await (await answer).json();
  expect(supplier.name).toBe(`Supplier ${sku}`);

  await page.goto("/products");
  await page.getByRole("button", { name: "New product" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("SKU").fill(sku);
  await form.getByLabel("Name").fill("Test product");
  await form.getByLabel("Price").fill("12.5");
  await form.getByLabel("Category").click();
  await page.getByRole("option", { name: "Electronics" }).click();
  await form.getByLabel("Supplier").click();
  await page.getByRole("option", { name: supplier.name }).click();
  await form.getByRole("button", { name: "Create product" }).click();
  await expect(form).toBeHidden();

  await page.getByLabel("Search name or SKU").fill(sku);
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(row(page, sku)).toContainText("$12.50");

  await row(page, sku).getByRole("button", { name: "Edit" }).click();
  await form.getByLabel("Name").fill("Edited product");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(row(page, sku)).toContainText("Edited product");

  await row(page, sku).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(row(page, sku)).toBeHidden();
  expect((await page.request.delete(`/api/suppliers/${supplier.id}`)).status()).toBe(204);
});

test("an OUT movement lowers the stock and the dashboard, and never below zero (RF-03, RF-06)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const { items } = await (await page.request.get("/api/products?q=SKU-003")).json();
  const { sku, stock, price } = items[0] as { sku: string; stock: number; price: string };
  await expect(page.getByRole("region", { name: "Indicators" })).toBeVisible();
  const before = { value: await indicator(page, "Inventory value"), today: await indicator(page, "Movements today") };

  await page.goto("/movements/new");
  await registerMovement(page, sku, "OUT", 1);
  await expect(page.getByText("Exit of 1 unit(s) registered")).toBeVisible();
  await registerMovement(page, sku, "OUT", stock);
  await expect(page.getByText(`Not enough stock: ${stock - 1} available`).first()).toBeVisible();

  await page.getByRole("link", { name: "Products" }).click();
  await page.getByLabel("Search name or SKU").fill(sku);
  await expect(row(page, sku).getByRole("cell", { name: String(stock - 1), exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect.poll(() => indicator(page, "Movements today")).toBe(before.today + 1);
  expect(await indicator(page, "Inventory value")).toBeCloseTo(before.value - Number(price), 2);

  // Leaves the stock as it was.
  await page.goto("/movements/new");
  await registerMovement(page, sku, "IN", 1);
  await expect(page.getByText("Entry of 1 unit(s) registered")).toBeVisible();
});

test("GraphQL: both roles read the summary, only ADMIN changes the minimum stock (RF-02)", async ({ page }) => {
  const send = async (query: string) => (await page.request.post("/api/graphql", { data: { query } })).json();

  await signIn(page, "OPERATOR");
  const { items } = await (await page.request.get("/api/products?q=SKU-003")).json();
  const { id, minStock } = items[0] as { id: string; minStock: number };
  const change = (value: number) => `mutation { updateMinStock(productId: "${id}", minStock: ${value}) { minStock } }`;
  expect((await send("{ inventorySummary { activeProducts } }")).data.inventorySummary.activeProducts).toBeGreaterThan(0);
  expect((await send(change(minStock + 1))).errors[0].extensions.code).toBe("FORBIDDEN");

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await signIn(page, "ADMIN");
  expect((await send(change(minStock + 1))).data.updateMinStock.minStock).toBe(minStock + 1);
  expect((await send(change(minStock))).data.updateMinStock.minStock).toBe(minStock);
});
