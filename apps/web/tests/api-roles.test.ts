import { beforeEach, describe, expect, it, vi } from "vitest";
import * as categories from "@/app/api/categories/route";
import * as category from "@/app/api/categories/[id]/route";
import * as movements from "@/app/api/movements/route";
import * as movement from "@/app/api/movements/[id]/route";
import * as products from "@/app/api/products/route";
import * as product from "@/app/api/products/[id]/route";
import * as realtimeToken from "@/app/api/realtime/token/route";
import * as suppliers from "@/app/api/suppliers/route";
import * as supplier from "@/app/api/suppliers/[id]/route";

const session = vi.hoisted(() => ({ role: undefined as string | undefined }));

// A simple requireRole: the real one reads the session (IP-37).
vi.mock("@/lib/authz", async () => {
  const { HttpError } = await import("@/lib/errors");
  return {
    requireRole: async (...roles: string[]) => {
      if (!session.role) throw new HttpError(401, "Sign in to continue");
      if (!roles.includes(session.role)) throw new HttpError(403, "Not allowed");
      return { id: "user", role: session.role };
    },
  };
});

const context = { params: Promise.resolve({ id: "not-a-uuid" }) };

/** Every request is invalid on purpose: 400 means "the role is allowed", without using the database. */
const lists = [products.GET, categories.GET, suppliers.GET, movements.GET];
const readOne = [product.GET, category.GET, supplier.GET, movement.GET];
const adminWrites = {
  POST: [products.POST, categories.POST, suppliers.POST],
  PATCH: [product.PATCH, category.PATCH, supplier.PATCH],
  DELETE: [product.DELETE, category.DELETE, supplier.DELETE],
};

async function statuses(handlers: readonly unknown[], method = "GET", query = "") {
  const body = method === "POST" || method === "PATCH" ? "{}" : undefined;
  const answers = handlers.map((handler) =>
    (handler as typeof product.GET)(new Request(`http://test/${query}`, { method, body }), context),
  );
  return new Set((await Promise.all(answers)).map((response) => response.status));
}

async function allStatuses() {
  return {
    lists: await statuses(lists, "GET", "?page=0"),
    readOne: await statuses(readOne),
    post: await statuses(adminWrites.POST, "POST"),
    patch: await statuses(adminWrites.PATCH, "PATCH"),
    delete: await statuses(adminWrites.DELETE, "DELETE"),
    movement: await statuses([movements.POST], "POST"),
  };
}

function only(status: number) {
  return new Set([status]);
}

describe("permission matrix of the REST API (RF-02, MON-03)", () => {
  beforeEach(() => {
    session.role = undefined;
  });

  it("answers 401 to everything without a session", async () => {
    for (const result of Object.values(await allStatuses())) expect(result).toEqual(only(401));
    expect(await statuses([realtimeToken.GET])).toEqual(only(401));
  });

  it("lets OPERATOR read and register movements, and nothing else", async () => {
    session.role = "OPERATOR";
    expect(await allStatuses()).toEqual({
      lists: only(400),
      readOne: only(400),
      post: only(403),
      patch: only(403),
      delete: only(403),
      movement: only(400),
    });
  });

  it("lets ADMIN do everything", async () => {
    session.role = "ADMIN";
    for (const result of Object.values(await allStatuses())) expect(result).toEqual(only(400));
  });
});
