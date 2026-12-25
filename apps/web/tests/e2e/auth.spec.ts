import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/** Signs in with the demo users of the seed. Their passwords are in .env. */
async function signIn(page: Page, role: "ADMIN" | "OPERATOR") {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${role.toLowerCase()}@inventory.example`);
  await page.getByLabel("Password").fill(process.env[`SEED_${role}_PASSWORD`] ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

/** A valid product with a new SKU. */
async function newProduct(page: Page) {
  const [category, supplier] = await Promise.all(
    ["categories", "suppliers"].map(async (path) => (await (await page.request.get(`/api/${path}`)).json()).items[0]),
  );
  return { sku: `E2E-${randomUUID()}`, name: "Test", price: "1.00", categoryId: category.id, supplierId: supplier.id };
}

test("sign-out ends the session (RF-01)", async ({ page }) => {
  await signIn(page, "ADMIN");
  expect((await page.request.get("/api/products")).status()).toBe(200);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  expect((await page.request.get("/api/products")).status()).toBe(401);
});

test("a wrong password shows a general message and asks again (RF-01)", async ({ page }) => {
  await page.goto("/users");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fusers$/);
  await page.getByLabel("Email").fill(`${randomUUID()}@inventory.example`);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is wrong")).toBeVisible();
});

test("ADMIN creates a product (RF-02)", async ({ page }) => {
  await signIn(page, "ADMIN");
  const answer = await page.request.post("/api/products", { data: await newProduct(page) });
  expect(answer.status()).toBe(201);
  const { id } = await answer.json();
  expect((await page.request.delete(`/api/products/${id}`)).status()).toBe(204);
});

test("OPERATOR gets 403 when creating products or users, and cannot see the users (RF-02)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const user = { name: "Test", email: `${randomUUID()}@inventory.example`, role: "ADMIN", password: randomUUID() };
  expect((await page.request.post("/api/products", { data: await newProduct(page) })).status()).toBe(403);
  expect((await page.request.post("/api/users", { data: user })).status()).toBe(403);
  expect((await page.request.get("/api/users")).status()).toBe(403);

  await page.goto("/users");
  await expect(page.getByText("You do not have permission to see this page.")).toBeVisible();
});
