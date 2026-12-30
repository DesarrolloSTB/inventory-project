import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("the assistant follows authenticated screens and uses their context", async ({ page }) => {
  await signIn(page, "OPERATOR");
  await page.goto("/products");

  const launcher = page.getByRole("button", { name: "Need help? Open assistant" });
  await expect(launcher).toBeVisible();
  await launcher.click();

  const panel = page.getByRole("dialog", { name: "Inventory assistant" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Viewing Products")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Which products are low on stock?" })).toBeVisible();

  let submitted: { text?: string; screen?: string } | undefined;
  await page.route("**/api/ai/chat", async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ json: { answer: "This screen shows the product list." } });
  });
  await panel.getByRole("button", { name: "Which products are low on stock?" }).click();
  await expect(panel.getByText("This screen shows the product list.")).toBeVisible();
  expect(submitted).toMatchObject({ text: "Which products are low on stock?", screen: "products" });

  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Assistant" })).toHaveCount(0);
  await page.getByRole("link", { name: "Movements" }).click();
  await expect(panel.getByText("Viewing Movements")).toBeVisible();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(panel.getByText("Viewing Dashboard")).toBeVisible();

  await page.unroute("**/api/ai/chat");
  await page.route("**/api/ai/chat", (route) => route.fulfill({ status: 429, json: { error: "Limit reached", requestId: "x" } }));
  await panel.getByLabel("Ask about this screen or inventory").fill("Another question");
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(panel.getByRole("alert")).toHaveText("Limit reached");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(launcher).toBeFocused();

  // The old page no longer exists.
  expect((await page.goto("/assistant"))?.status()).toBe(404);
});
