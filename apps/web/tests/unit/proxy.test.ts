import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const mocks = vi.hoisted(() => ({ session: null as object | null }));
vi.mock("@/auth", () => ({ auth: async () => mocks.session }));

function send(path: string, init: { method?: string; headers?: HeadersInit } = {}) {
  const request = new NextRequest(`http://localhost:3000${path}`, init);
  request.headers.set("host", "localhost:3000");
  return proxy(request);
}

afterEach(() => {
  vi.unstubAllEnvs();
  mocks.session = null;
});

describe("proxy", () => {
  it("sends a signed-out visitor to the login page and remembers the page", async () => {
    const answer = await send("/users?page=2");
    expect(answer.headers.get("location")).toBe("http://localhost:3000/login?callbackUrl=%2Fusers%3Fpage%3D2");
    mocks.session = {};
    expect((await send("/users")).headers.get("location")).toBeNull();
  });

  it("blocks writes from another site (CSRF, MON-07)", async () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://app.example");
    const post = async (origin?: string) =>
      (await send("/api/products", { method: "POST", headers: origin ? { origin } : {} })).status;
    expect(await post("https://evil.example")).toBe(403);
    expect(await post("null")).toBe(403);
    expect(await post("http://localhost:3000")).toBe(200);
    expect(await post("https://app.example")).toBe(200);
    expect(await post()).toBe(200); // the supplier webhook and other servers
  });

  it("does not block reads: the browser already hides them from other sites", async () => {
    const answer = await send("/api/public/products", { headers: { origin: "https://evil.example" } });
    expect(answer.status).toBe(200);
  });

  it("allows only the sites of ALLOWED_ORIGINS in CORS, and never with the session (MON-07)", async () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://app.example, https://other.example");
    for (const method of ["GET", "OPTIONS"]) {
      const headersFor = async (origin: string) =>
        (await send("/api/public/products", { method, headers: { origin } })).headers;
      expect((await headersFor("https://other.example")).get("access-control-allow-origin")).toBe("https://other.example");
      expect((await headersFor("https://other.example")).get("access-control-allow-credentials")).toBeNull();
      expect((await headersFor("https://evil.example")).get("access-control-allow-origin")).toBeNull();
    }
  });
});
