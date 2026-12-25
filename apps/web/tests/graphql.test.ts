import { readFileSync } from "node:fs";
import { buildSchema, lexicographicSortSchema, printSchema } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/graphql/route";
import { schema } from "@/app/api/graphql/schema";
import { HttpError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  role: undefined as string | undefined,
  getInventorySummary: vi.fn(),
  updateProduct: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/modules/dashboard/server", () => ({ getInventorySummary: mocks.getInventorySummary }));
vi.mock("@/modules/products/server", () => ({ updateProduct: mocks.updateProduct }));
// A simple requireRole: the real one reads the session (IP-37).
vi.mock("@/lib/authz", () => ({
  requireRole: async () => {
    if (!mocks.role) throw new HttpError(401, "Sign in to continue");
    return { id: "user", role: mocks.role };
  },
}));

const ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";
const SUMMARY = "{ inventorySummary { activeProducts inventoryValue } }";
const MUTATION = `mutation ($id: ID!, $min: Int!) {
  updateMinStock(productId: $id, minStock: $min) { id minStock }
}`;

async function send(body: unknown) {
  const response = await POST(
    new Request("http://test/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
  const { data, errors } = await response.json();
  return { status: response.status, data, error: errors?.[0], extensions: errors?.[0].extensions };
}

const updateMinStock = (min: unknown, id = ID) => send({ query: MUTATION, variables: { id, min } });

describe("POST /api/graphql", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.role = "ADMIN";
    mocks.getInventorySummary.mockResolvedValue({ activeProducts: 3, inventoryValue: "90.00" });
    mocks.updateProduct.mockImplementation(async (id, data) => ({ id, ...data }));
  });

  it("has the types of the contract", () => {
    const contract = readFileSync("../../docs/api-contracts/schema.graphql", "utf8");
    const print = (value: typeof schema) => printSchema(lexicographicSortSchema(value));
    expect(print(schema)).toBe(print(buildSchema(contract)));
  });

  it("answers 401 without a session, also to introspection and wrong queries", async () => {
    mocks.role = undefined;
    for (const query of [SUMMARY, "{ __schema { types { name } } }", "{ inventorySummar }"]) {
      const { status, data, extensions } = await send({ query });
      expect(status).toBe(401);
      expect(data).toBeFalsy();
      expect(extensions).toEqual({ code: "UNAUTHENTICATED", requestId: expect.any(String) });
    }
    expect(mocks.getInventorySummary).not.toHaveBeenCalled();
  });

  it("lets OPERATOR query, but not change the minimum stock", async () => {
    mocks.role = "OPERATOR";
    expect(await send({ query: SUMMARY })).toMatchObject({
      status: 200,
      data: { inventorySummary: { activeProducts: 3, inventoryValue: "90.00" } },
    });
    expect(await updateMinStock(4)).toMatchObject({ status: 200, extensions: { code: "FORBIDDEN" } });
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it("lets ADMIN change the minimum stock", async () => {
    expect(await updateMinStock(4)).toMatchObject({
      status: 200,
      data: { updateMinStock: { id: ID, minStock: 4 } },
    });
    expect(mocks.updateProduct).toHaveBeenCalledWith(ID, { minStock: 4 });
  });

  it("rejects invalid values with the field, and does not write", async () => {
    expect(await updateMinStock(-1)).toMatchObject({
      status: 400,
      extensions: { code: "BAD_USER_INPUT", fieldErrors: { minStock: [expect.any(String)] } },
    });
    expect((await updateMinStock(1, "not-a-uuid")).status).toBe(400);
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid JSON", "{"],
    ["a syntax error", { query: "{" }],
    ["an unknown field", { query: "{ nope }" }],
    ["a variable of another type", { query: MUTATION, variables: { id: ID, min: "4" } }],
    ["no query", {}],
  ])("answers 400 with code and requestId to %s", async (_name, body) => {
    const { status, extensions } = await send(body);
    expect(status).toBe(400);
    expect(extensions).toMatchObject({ code: expect.any(String), requestId: expect.any(String) });
  });

  it("hides unexpected errors and logs them with the same requestId", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getInventorySummary.mockRejectedValue(new Error("password=secret"));
    const { status, error, extensions } = await send({ query: SUMMARY });
    expect(status).toBe(500);
    expect(error.message).toBe("Internal server error");
    expect(JSON.stringify(error)).not.toContain("secret");
    expect(log).toHaveBeenCalledWith(`[${extensions.requestId}]`, expect.any(Error));
    log.mockRestore();
  });

  it("does not open GraphiQL or GET queries outside development", async () => {
    expect((await GET(new Request("http://test/api/graphql?query={__typename}"))).status).toBe(405);
  });
});
