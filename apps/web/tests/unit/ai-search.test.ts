import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ai/search/route";
import { HttpError } from "@/lib/errors";

const ELECTRONICS = "11111111-1111-4111-8111-111111111111";
const OFFICE = "22222222-2222-4222-8222-222222222222";

const mocks = vi.hoisted(() => ({ signedIn: true, parse: vi.fn() }));

vi.mock("@/lib/authz", () => ({
  requireRole: async () => {
    if (!mocks.signedIn) throw new HttpError(401, "Sign in to continue");
  },
}));
vi.mock("@/modules/categories/server", () => ({
  listCategories: async () => ({
    items: [
      { id: ELECTRONICS, name: "Electronics" },
      { id: OFFICE, name: "Office supplies" },
    ],
  }),
}));
// The tests never call the real API.
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { parse: mocks.parse };
  },
}));

async function search(body: unknown) {
  const request = new Request("http://test/api/ai/search", { method: "POST", body: JSON.stringify(body) });
  const response = await POST(request, {});
  return { status: response.status, body: await response.json() };
}

const modelAnswers = (parsed_output: unknown, stop_reason = "end_turn") =>
  mocks.parse.mockResolvedValue({ parsed_output, stop_reason });

/** The three phrases of docs/design/ai-interface.md. */
const EXAMPLES = [
  ["low stock electronics", { q: "", categoryId: ELECTRONICS, lowStock: true }],
  ["show me the wireless mouse", { q: "wireless mouse", categoryId: "", lowStock: false }],
  ["notebooks in office supplies", { q: "notebook", categoryId: OFFICE, lowStock: false }],
] as const;

beforeEach(() => {
  mocks.signedIn = true;
  mocks.parse.mockReset();
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/ai/search without an API key", () => {
  it.each(EXAMPLES)("understands %o", async (text, filters) => {
    expect(await search({ text })).toEqual({ status: 200, body: filters });
    expect(mocks.parse).not.toHaveBeenCalled();
  });

  it("does not confuse a word with a part of a category or of 'low stock'", async () => {
    expect((await search({ text: "office chairs" })).body).toEqual({ q: "office chair", categoryId: "", lowStock: false });
    expect((await search({ text: "yellow stockings" })).body.lowStock).toBe(false);
  });

  it("needs a session and a text of 1 to 200 characters", async () => {
    for (const text of ["", "   ", "x".repeat(201), 5]) expect((await search({ text })).status).toBe(400);
    mocks.signedIn = false;
    expect((await search({ text: "mouse" })).status).toBe(401);
  });
});

describe("POST /api/ai/search with an API key", () => {
  beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", "test-key"));

  it("uses the answer of the model and changes the category name to its id", async () => {
    modelAnswers({ q: "", category: "Electronics", lowStock: true });
    const { body } = await search({ text: "electrónicos que se están acabando" });
    expect(body).toEqual({ q: "", categoryId: ELECTRONICS, lowStock: true });
  });

  it("ignores a category that does not exist", async () => {
    modelAnswers({ q: "cable", category: "Toys", lowStock: false });
    expect((await search({ text: "cable toys" })).body).toEqual({ q: "cable", categoryId: "", lowStock: false });
  });

  it("uses the rules when the model fails or its answer is not valid", async () => {
    const [text, filters] = EXAMPLES[0];
    mocks.parse.mockRejectedValue(new Error("timeout"));
    expect((await search({ text })).body).toEqual(filters);
    modelAnswers(null, "refusal");
    expect((await search({ text })).body).toEqual(filters);
    modelAnswers({ q: "x".repeat(500), category: null, lowStock: false });
    expect((await search({ text })).body).toEqual(filters);
    expect(console.warn).toHaveBeenCalledTimes(3);
  });
});
