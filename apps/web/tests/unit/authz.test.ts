import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/users/route";
import { PATCH } from "@/app/api/users/[id]/route";
import * as products from "@/app/api/products/route";

const ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";

const mocks = vi.hoisted(() => ({
  /** The id inside the cookie. */
  sessionId: undefined as string | undefined,
  findUnique: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/auth", () => ({
  // The cookie always says ADMIN: the answers must come from the database.
  auth: async () => (mocks.sessionId ? { user: { id: mocks.sessionId, role: "ADMIN" } } : null),
}));
vi.mock("@inventory/db", async (original) => ({
  ...(await original<typeof import("@inventory/db")>()),
  prisma: { user: { findUnique: mocks.findUnique, create: mocks.create, update: mocks.update } },
}));

function signIn(role: string, active = true) {
  mocks.sessionId = ID;
  mocks.findUnique.mockResolvedValue({ id: ID, name: "Ana", role, active });
}

const send = (method: string, body?: unknown) =>
  new Request("http://test/api", { method, body: body ? JSON.stringify(body) : undefined });
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const newUser = { name: "Luis", email: "luis@inv.ec", role: "OPERATOR", password: "correct horse battery" };

describe("sessions and roles in the API (RF-01, RF-02, MON-03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sessionId = undefined;
  });

  it("answers 401 without a session", async () => {
    expect((await GET(send("GET"), {})).status).toBe(401);
    expect((await POST(send("POST", newUser), {})).status).toBe(401);
  });

  it("answers 401 when the user was deactivated or deleted after signing in", async () => {
    signIn("ADMIN", false);
    expect((await GET(send("GET"), {})).status).toBe(401);
    mocks.findUnique.mockResolvedValue(null);
    expect((await GET(send("GET"), {})).status).toBe(401);
  });

  it("answers 403 to OPERATOR in users and in new products, and saves nothing", async () => {
    signIn("OPERATOR"); // the cookie still says ADMIN
    expect((await GET(send("GET"), {})).status).toBe(403);
    expect((await POST(send("POST", newUser), {})).status).toBe(403);
    expect((await PATCH(send("PATCH", { role: "ADMIN" }), context(ID))).status).toBe(403);
    expect((await products.POST(send("POST", {}), {})).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("lets ADMIN create a user, and saves the hash and never the password", async () => {
    signIn("ADMIN");
    mocks.create.mockResolvedValue({ id: ID });
    expect((await POST(send("POST", newUser), {})).status).toBe(201);
    const { data, select } = mocks.create.mock.calls[0][0];
    expect(data.passwordHash).toMatch(/^\$2b\$12\$/);
    expect(JSON.stringify(data)).not.toContain(newUser.password);
    expect(select).not.toHaveProperty("passwordHash");
  });

  it("does not let admins remove their own access", async () => {
    signIn("ADMIN");
    for (const change of [{ role: "OPERATOR" }, { active: false }]) {
      expect((await PATCH(send("PATCH", change), context(ID))).status).toBe(409);
    }
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
