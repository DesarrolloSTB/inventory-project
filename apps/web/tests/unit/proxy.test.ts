import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

// The real `auth` adds the session of the cookie to the request, as `auth`.
vi.mock("@/auth", () => ({ auth: (handler: unknown) => handler }));

function send(path: string, { session, ...init }: { session?: object; method?: string; headers?: HeadersInit } = {}) {
  const request = new NextRequest(`http://localhost:3000${path}`, init);
  request.headers.set("host", "localhost:3000");
  const run = proxy as unknown as (request: NextRequest) => Response;
  return run(Object.assign(request, { auth: session ?? null }));
}

afterEach(() => vi.unstubAllEnvs());

describe("proxy", () => {
  it("sends a signed-out visitor to the login page and remembers the page", () => {
    const answer = send("/users?page=2");
    expect(answer.headers.get("location")).toBe("http://localhost:3000/login?callbackUrl=%2Fusers%3Fpage%3D2");
    expect(send("/users", { session: {} }).headers.get("location")).toBeNull();
  });

  it("blocks writes from another site (CSRF, MON-07)", () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://app.example");
    const post = (origin?: string) =>
      send("/api/products", { method: "POST", headers: origin ? { origin } : {} }).status;
    expect(post("https://evil.example")).toBe(403);
    expect(post("null")).toBe(403);
    expect(post("http://localhost:3000")).toBe(200);
    expect(post("https://app.example")).toBe(200);
    expect(post()).toBe(200); // the supplier webhook and other servers
  });

  it("does not block reads: the browser already hides them from other sites", () => {
    expect(send("/api/public/products", { headers: { origin: "https://evil.example" } }).status).toBe(200);
  });
});
