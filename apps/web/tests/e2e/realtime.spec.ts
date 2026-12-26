import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("an OUT in one browser alerts the other one and refreshes its dashboard (RF-06, RF-07)", async ({ browser }) => {
  const [adminContext, operatorContext] = [await browser.newContext(), await browser.newContext()];
  const [admin, operator] = [await adminContext.newPage(), await operatorContext.newPage()];

  const socket = admin.waitForEvent("websocket", (ws) => ws.url().includes("/socket.io/"));
  await signIn(admin, "ADMIN");
  await socket;
  const card = (title: string) =>
    admin
      .getByRole("region", { name: "Indicators" })
      .locator("[data-slot=card]", { hasText: title })
      .getByRole("paragraph");
  const lowBefore = Number(await card("Low stock").innerText());
  const todayBefore = Number(await card("Movements today").innerText());

  await signIn(operator, "OPERATOR");
  const { items } = await (await operator.request.get("/api/products?q=SKU-004")).json();
  const { id, sku, name, stock, minStock } = items[0];
  const quantity = stock - minStock;
  expect(quantity).toBeGreaterThan(0);

  await operator.goto("/movements/new");
  await operator.getByLabel("Product").click();
  await operator.getByRole("option", { name: sku }).click();
  await operator.getByRole("radio", { name: "OUT" }).check();
  await operator.getByLabel("Quantity").fill(String(quantity));
  await operator.getByRole("button", { name: "Register movement" }).click();

  // The admin does not touch the page.
  await expect(admin.getByText(`Low stock: ${name}`)).toBeVisible();
  await expect(admin.getByText(`${sku} has ${minStock} left. The minimum is ${minStock}.`)).toBeVisible();
  await expect(card("Low stock")).toHaveText(String(lowBefore + 1));
  await expect(card("Movements today")).toHaveText(String(todayBefore + 1));

  // Leaves the stock as it was. An IN refreshes the other browser too, without an alert.
  const back = await operator.request.post("/api/movements", { data: { productId: id, type: "IN", quantity } });
  expect(back.status()).toBe(201);
  await expect(card("Low stock")).toHaveText(String(lowBefore));

  await adminContext.close();
  await operatorContext.close();
});
