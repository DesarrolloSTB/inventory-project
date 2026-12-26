import type { Page } from "@playwright/test";

/** Signs in with the demo users of the seed. Their passwords are in .env. */
export async function signIn(page: Page, role: "ADMIN" | "OPERATOR") {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${role.toLowerCase()}@inventory.example`);
  await page.getByLabel("Password").fill(process.env[`SEED_${role}_PASSWORD`] ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}
