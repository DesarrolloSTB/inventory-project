import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

const PAGES = ["/dashboard", "/products", "/movements", "/categories", "/suppliers", "/users", "/assistant", "/movements/new", "/catalog"];

for (const width of [360, 768, 1280]) {
  test(`the main pages fit in ${width} px without horizontal scroll (RF-08)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signIn(page, "ADMIN");
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await expect(page.getByLabel(/^Loading/)).toHaveCount(0);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(extra, path).toBeLessThanOrEqual(0);
    }
  });
}
