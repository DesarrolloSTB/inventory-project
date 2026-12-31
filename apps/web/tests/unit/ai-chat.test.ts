import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ai/chat/route";
import { HttpError } from "@/lib/errors";
import { toolDefinitions } from "@/modules/ai/server";

const mocks = vi.hoisted(() => ({
  signedIn: true,
  fetch: vi.fn(),
  listProducts: vi.fn(),
  listSuppliers: vi.fn(),
  listMovements: vi.fn(),
}));

vi.mock("@/lib/authz", () => ({
  requireRole: async () => {
    if (!mocks.signedIn) throw new HttpError(401, "Sign in to continue");
  },
}));
vi.mock("@/modules/products/server", () => ({ listProducts: mocks.listProducts }));
vi.mock("@/modules/suppliers/server", () => ({ listSuppliers: mocks.listSuppliers }));
vi.mock("@/modules/movements/server", () => ({ listMovements: mocks.listMovements }));
vi.mock("@/modules/categories/server", () => ({
  listCategories: async () => ({ items: [{ id: "office-id", name: "Office supplies", productCount: 1 }], total: 1 }),
}));
vi.mock("@/modules/dashboard/server", () => ({ getInventorySummary: vi.fn(), getLowStockProducts: vi.fn() }));

async function ask(text: unknown, screen?: string) {
  const request = new Request("http://test/api/ai/chat", {
    method: "POST",
    body: JSON.stringify(screen ? { text, screen } : { text }),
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
const sentBody = (request: number) => JSON.parse(mocks.fetch.mock.calls[request][1].body);
/** What the model received from the last query. */
const toolResult = () => JSON.parse(sentBody(1).messages.at(-1).content);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.signedIn = true;
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubGlobal("fetch", mocks.fetch); // the tests never call the real API
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/ai/chat", () => {
  it("offers only the six queries that read", () => {
    expect(toolDefinitions.map((tool) => tool.function.name)).toEqual([
      "listProducts",
      "listCategories",
      "listSuppliers",
      "listMovements",
      "getInventorySummary",
      "getLowStockProducts",
    ]);
  });

  it("runs the query that the model asks for and answers with its text", async () => {
    const product = { id: "p1", supplierId: "s1", sku: "SKU-1", name: "Pen", price: "1.00", stock: 2, minStock: 5, active: true };
    mocks.listProducts.mockResolvedValue({ items: [product], page: 1, total: 1 });
    calls("listProducts", '{"category":"office supplies","lowStock":true}');
    says("Only the pen.");

    expect(await ask("what is running low?")).toEqual({ status: 200, body: { answer: "Only the pen." } });
    expect(mocks.listProducts).toHaveBeenCalledWith({ page: 1, pageSize: 20, lowStock: true, categoryId: "office-id" });
    const { sku, name, price, stock, minStock, active } = product;
    expect(toolResult()).toEqual({ items: [{ sku, name, price, stock, minStock, active }], page: 1, total: 1 });
  });

  it("sends a validated current-screen context to the model", async () => {
    says("This is the product list.");
    expect(await ask("What am I looking at?", "products")).toEqual({
      status: 200,
      body: { answer: "This is the product list." },
    });
    expect(sentBody(0).messages[0].content).toContain("Current screen: Products: the searchable inventory list");
  });

  it("never sends contact data of suppliers, or users and reasons of movements", async () => {
    mocks.listSuppliers.mockResolvedValue({ items: [{ id: "s1", name: "ACME", email: "a@b.c", phone: "1", ruc: "2" }], total: 1 });
    calls("listSuppliers");
    says("ACME");
    await ask("suppliers?");
    expect(toolResult().items).toEqual([{ name: "ACME" }]);

    mocks.fetch.mockReset();
    mocks.listMovements.mockResolvedValue({
      items: [{ product: { sku: "SKU-1", name: "Pen" }, user: { name: "Ana" }, type: "IN", quantity: 3, reason: "private", createdAt: "now" }],
      total: 1,
    });
    calls("listMovements");
    says("One");
    await ask("movements?");
    expect(toolResult().items).toEqual([{ sku: "SKU-1", product: "Pen", type: "IN", quantity: 3, createdAt: "now" }]);
  });

  it.each([
    ["deleteProduct", "{}", "Unknown tool"],
    ["constructor", "{}", "Unknown tool"],
    ["listProducts", '{"pageSize":100000}', "The arguments are not valid"],
    ["listProducts", "not json", "The arguments are not valid"],
    ["listProducts", '{"category":"Toys"}', "Category not found"],
  ])("does not run %s with %s", async (name, args, error) => {
    calls(name, args);
    says("Sorry");
    expect((await ask("hi")).status).toBe(200);
    expect(toolResult()).toMatchObject({ error });
    expect(mocks.listProducts).not.toHaveBeenCalled();
  });

  it("stops after three requests", async () => {
    mocks.fetch.mockImplementation(async () =>
      reply({ tool_calls: [{ id: "x", type: "function", function: { name: "nope", arguments: "{}" } }] }),
    );
    expect((await ask("loop")).status).toBe(503);
    expect(mocks.fetch).toHaveBeenCalledTimes(3);
    expect(sentBody(2).tool_choice).toBe("none");
  });

  it("explains the limit, a failure and a missing key", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response("{}", { status: 429 }));
    expect(await ask("hi")).toMatchObject({ status: 429, body: { error: expect.stringContaining("usage limit") } });
    mocks.fetch.mockRejectedValueOnce(new Error("timeout"));
    expect((await ask("hi")).status).toBe(503);
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await ask("hi")).status).toBe(503);
    expect(mocks.fetch).toHaveBeenCalledTimes(2);
  });

  it("needs a session and a text of 1 to 500 characters", async () => {
    for (const text of ["", "   ", "x".repeat(501), 5]) expect((await ask(text)).status).toBe(400);
    expect((await ask("hi", "not-a-screen")).status).toBe(400);
    mocks.signedIn = false;
    expect((await ask("hi")).status).toBe(401);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
