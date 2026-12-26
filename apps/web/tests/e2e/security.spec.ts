import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

const OWN_ORIGIN = (process.env.ALLOWED_ORIGINS ?? "").split(",")[0];
const EVIL_ORIGIN = "https://evil.example";

test("pages and endpoints send the security headers (MON-07)", async ({ request }) => {
  for (const path of ["/login", "/api/health"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
  }
});

test("only the allowed origin can read the API or write in it (MON-07)", async ({ page }) => {
  await signIn(page, "ADMIN");
  const read = async (origin: string) =>
    (await page.request.get("/api/public/products", { headers: { origin } })).headers()["access-control-allow-origin"];
  expect(await read(OWN_ORIGIN)).toBe(OWN_ORIGIN);
  expect(await read(EVIL_ORIGIN)).toBeUndefined();

  const write = await page.request.post("/api/categories", {
    headers: { origin: EVIL_ORIGIN },
    data: { name: "From another site" },
  });
  expect(write.status()).toBe(403);
});

test("the session cookie is HttpOnly and SameSite=Lax (MON-02)", async ({ page }) => {
  await signIn(page, "OPERATOR");
  const cookie = (await page.context().cookies()).find(({ name }) => name.endsWith("authjs.session-token"));
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
});

test("SQL in the search is only text, and an unknown field is rejected (MON-01, MON-04)", async ({ page }) => {
  await signIn(page, "ADMIN");
  const search = await page.request.get("/api/products", { params: { q: "' OR 1=1 --" } });
  expect(search.status()).toBe(200);
  expect((await search.json()).total).toBe(0);

  const extra = await page.request.post("/api/categories", { data: { name: "Extra field", role: "ADMIN" } });
  expect(extra.status()).toBe(400);
});

test("the API never returns a password hash (MON-05)", async ({ page }) => {
  await signIn(page, "ADMIN");
  const answer = await page.request.get("/api/users");
  expect(answer.status()).toBe(200);
  expect(await answer.text()).not.toMatch(/password|\$2[aby]\$/i);
});
