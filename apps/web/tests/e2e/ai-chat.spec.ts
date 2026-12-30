import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("the assistant answers a question and shows a limit alert (Unit 5)", async ({ page }) => {
  const limitError = "The assistant reached its usage limit. Try again later.";
  let requestCount = 0;

  await page.route("**/api/ai/chat", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    requestCount += 1;
    if (requestCount === 1) {
      return route.fulfill({ json: { answer: "Wireless mouse (SKU-002) is low on stock." } });
    }
    return route.fulfill({ status: 429, json: { error: limitError, requestId: "x" } });
  });

  await signIn(page, "OPERATOR");
  await page.goto("/assistant");

  const input = page.getByLabel("Your question");
  const ask = page.getByRole("button", { name: "Ask" });
  const answers = page.getByRole("log", { name: "Answers" });

  await input.fill("Which products are low?");
  await ask.click();
  await expect(answers).toContainText("Which products are low?");
  await expect(answers).toContainText("Wireless mouse (SKU-002) is low on stock.");

  await input.fill("What is the inventory value?");
  await ask.click();
  await expect(page.getByRole("alert").filter({ hasText: limitError })).toBeVisible();
});
