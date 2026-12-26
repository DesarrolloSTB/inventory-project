import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./sign-in";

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

test("an answer that arrives after sign-out does not open the session again (RF-01)", async ({ page }) => {
  await signIn(page, "ADMIN");
  let release = () => {};
  const signedOut = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/products?late", async (route) => {
    const response = await route.fetch(); // the server answers while the session is open
    await signedOut;
    await route.fulfill({ response });
  });
  const sent = page.waitForRequest("**/products?late");
  const received = page.waitForResponse("**/products?late");
  await page.evaluate(() => void fetch("/products?late"));
  await sent;

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  release();
  await received;
  expect((await page.request.get("/api/products")).status()).toBe(401);
});
