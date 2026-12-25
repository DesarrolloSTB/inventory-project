import { afterEach, describe, expect, it, vi } from "vitest";
import { apiErrorSchema, categoryInputSchema } from "@inventory/schemas";
import { HttpError, route } from "@/lib/errors";
import { readBody } from "@/lib/request";

async function answerOf(handler: (request: Request) => Promise<Response>, body = "{}") {
  const response = await route(handler)(new Request("http://test", { method: "POST", body }), {});
  return { status: response.status, body: apiErrorSchema.parse(await response.json()) };
}

afterEach(() => vi.restoreAllMocks());

describe("route (MON-06)", () => {
  it("hides an unexpected error and logs it with the same requestId", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { status, body } = await answerOf(async () => {
      throw new Error("password=secret at db.ts:10");
    });
    expect(status).toBe(500);
    expect(body.error).toBe("Internal server error");
    expect(log).toHaveBeenCalledWith(`[${body.requestId}]`, expect.any(Error));
  });

  it("answers 400 with the message of each field (MON-01)", async () => {
    const { status, body } = await answerOf(async (request) =>
      Response.json(await readBody(request, categoryInputSchema)),
    );
    expect(status).toBe(400);
    expect(body.fieldErrors).toHaveProperty("name");
  });

  it("answers 400 when the body is not JSON", async () => {
    const { status, body } = await answerOf(
      async (request) => Response.json(await readBody(request, categoryInputSchema)),
      "{oops",
    );
    expect(status).toBe(400);
    expect(body.error).toBe("The body is not valid JSON");
  });

  it("keeps the status and message of an HttpError", async () => {
    const { status, body } = await answerOf(async () => {
      throw new HttpError(409, "The category has products");
    });
    expect([status, body.error]).toEqual([409, "The category has products"]);
  });
});
