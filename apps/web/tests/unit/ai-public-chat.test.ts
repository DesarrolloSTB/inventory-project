import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/public/ai/chat/route";
import { publicToolDefinitions, resetPublicChatAttempts } from "@/modules/ai/server";

const mocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  listPublicProducts: vi.fn(),
}));

vi.mock("@/modules/products/server", () => ({ listPublicProducts: mocks.listPublicProducts }));

async function askPublic(text: unknown, ip = "198.51.100.1") {
  const request = new Request("http://test/api/public/ai/chat", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify({ text }),
  });
  const response = await POST(request, {});
  return { status: response.status, body: await response.json() };
}

const reply = (message: unknown) => Response.json({ choices: [{ message }] });
const says = (content: string) => mocks.fetch.mockResolvedValueOnce(reply({ content }));
const calls = (name: string, args = "{}") =>
  mocks.fetch.mockResolvedValueOnce(
    reply({ tool_calls: [{ id: "call-1", type: "function", function: { name, arguments: args } }] }),
  );
const toolResult = () => JSON.parse(JSON.parse(mocks.fetch.mock.calls[1][1].body).messages.at(-1).content);

beforeEach(() => {
  vi.resetAllMocks();
  resetPublicChatAttempts();
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubGlobal("fetch", mocks.fetch);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/public/ai/chat", () => {
  it("offers only listPublicProducts", () => {
    expect(publicToolDefinitions.map((tool) => tool.function.name)).toEqual(["listPublicProducts"]);
  });

  it("answers without a session, forwards search, and sends only public product fields", async () => {
    mocks.listPublicProducts.mockResolvedValue({
      items: [{ id: "p1", sku: "SKU-001", name: "USB-C cable", price: "8.50", stock: 6 }],
      page: 1,
      total: 1,
    });
    calls("listPublicProducts", '{"search":"USB-C"}');
    says("USB-C cable is $8.50 with 6 in stock.");

    expect(await askPublic("What is the price of USB-C cable?")).toEqual({
      status: 200,
      body: { answer: "USB-C cable is $8.50 with 6 in stock." },
    });
    expect(mocks.listPublicProducts).toHaveBeenCalledWith({ page: 1, pageSize: 20, q: "USB-C" });
    expect(toolResult()).toEqual({
      items: [{ sku: "SKU-001", name: "USB-C cable", price: "8.50", stock: 6 }],
      page: 1,
      total: 1,
    });
  });

  it.each(["listSuppliers", "listMovements", "getInventorySummary", "listProducts"])(
    "blocks private tool %s in public mode",
    async (toolName) => {
      calls(toolName);
      says("I can only check the public catalog.");
      expect((await askPublic("Tell me suppliers")).status).toBe(200);
      expect(toolResult()).toEqual({ error: "Unknown tool" });
      expect(mocks.listPublicProducts).not.toHaveBeenCalled();
    },
  );

  it("limits public requests to 10 per IP and 20 total per minute without counting IP rejections", async () => {
    for (let i = 0; i < 10; i++) {
      says("Ok");
      expect((await askPublic("hi", "203.0.113.5")).status).toBe(200);
    }
    // Rejected by IP limit: must not consume the 20/min total cap.
    expect((await askPublic("hi", "203.0.113.5")).status).toBe(429);
    expect((await askPublic("hi", "203.0.113.5")).status).toBe(429);

    for (let i = 0; i < 10; i++) {
      says("Ok");
      expect((await askPublic("hi", "203.0.113.6")).status).toBe(200);
    }
    // Total cap (20) reached: a fresh IP is now rejected too.
    expect((await askPublic("hi", "203.0.113.7")).status).toBe(429);
  });

  it("validates input text", async () => {
    for (const text of ["", "   ", "x".repeat(501), 42]) {
      expect((await askPublic(text)).status).toBe(400);
    }
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
