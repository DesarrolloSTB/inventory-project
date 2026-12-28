import { expect, test, type APIRequestContext } from "@playwright/test";
import { signIn } from "./sign-in";

/** HTML that the server sends, before any JavaScript runs. */
async function html(request: APIRequestContext, path: string) {
  const answer = await request.get(path, { maxRedirects: 0 });
  expect(answer.status(), path).toBe(200); // public: no redirect to the login
  return answer.text();
}

/** ISO date of the badge. */
const generatedAt = (page: string) => /data-slot="render-badge"[\s\S]*?dateTime="([^"]+)"/.exec(page)?.[1];

test("SSG: /about is public and its time does not change", async ({ request }) => {
  const first = generatedAt(await html(request, "/about"));
  expect(first).toBeTruthy();
  expect(generatedAt(await html(request, "/about"))).toBe(first);
});

test("SSR: the time of /dashboard changes in every reload", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const time = page.locator("[data-slot=render-badge] time");
  const first = await time.getAttribute("datetime");
  await page.reload();
  await expect(time).not.toHaveAttribute("datetime", first ?? "");
});

test("CSR: the browser loads /products and the badge shows when", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const answer = page.waitForResponse((response) => response.url().includes("/api/products?"));
  await page.goto("/products");
  expect((await answer).status()).toBe(200);
  await expect(page.locator("[data-slot=render-badge]")).toContainText("CSR");
  await expect(page.locator("[data-slot=render-badge] time")).toBeVisible();
});

test("ISR: a product change updates /catalog without a new build", async ({ page, request }) => {
  await signIn(page, "ADMIN");
  const { items } = await (await page.request.get("/api/products?q=SKU-004")).json();
  const { id, name } = items[0] as { id: string; name: string };
  const newName = `Renamed ${Date.now()}`;
  // The products are in the HTML. Next.js may send the old page once while it creates the new one.
  const catalogHas = (text: string) =>
    expect.poll(async () => (await html(request, "/catalog")).includes(text), { timeout: 20_000 }).toBe(true);

  await catalogHas("SKU-004");
  const before = generatedAt(await html(request, "/catalog"));
  try {
    expect((await page.request.patch(`/api/products/${id}`, { data: { name: newName } })).status()).toBe(200);
    await catalogHas(newName);
    expect(generatedAt(await html(request, "/catalog"))).not.toBe(before);
  } finally {
    await page.request.patch(`/api/products/${id}`, { data: { name } }); // leaves the name as it was
  }
  await catalogHas(name);
});

test("Jamstack: /catalog-static has no products in its HTML, the browser loads them", async ({ page, request }) => {
  const shell = await html(request, "/catalog-static");
  expect(shell).toContain("Jamstack");
  expect(shell).not.toContain("SKU-001");

  const answer = page.waitForResponse((response) => response.url().includes("/api/public/products"));
  await page.goto("/catalog-static");
  expect((await answer).status()).toBe(200);
  await expect(page.getByText("SKU-001", { exact: true })).toBeVisible();
  await expect(page.getByText("Data loaded in the browser")).toBeVisible();
});
