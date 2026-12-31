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

  it("answers without a session and sends only public product fields", async () => {
    mocks.listPublicProducts.mockResolvedValue({
      items: [{ id: "p1", sku: "SKU-001", name: "USB-C cable", price: "8.50", stock: 6 }],
      page: 1,
      total: 1,
    });
    calls("listPublicProducts");
    says("USB-C cable is $8.50 with 6 in stock.");

    expect(await askPublic("What is in stock?")).toEqual({
      status: 200,
      body: { answer: "USB-C cable is $8.50 with 6 in stock." },
    });
    expect(mocks.listPublicProducts).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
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

  it("limits public requests per IP (10 per minute)", async () => {
    for (let i = 0; i < 10; i++) {
      says("Ok");
      expect((await askPublic("hi", "203.0.113.5")).status).toBe(200);
    }
    expect((await askPublic("hi", "203.0.113.5")).status).toBe(429);
    says("Other IP works");
    expect((await askPublic("hi", "203.0.113.6")).status).toBe(200);
  });

  it("validates input text", async () => {
    for (const text of ["", "   ", "x".repeat(501), 42]) {
      expect((await askPublic(text)).status).toBe(400);
    }
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
