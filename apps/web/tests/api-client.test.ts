import { describe, expect, it } from "vitest";
import { ApiError, getJson, sendJson } from "../src/lib/api-client";

function fakeFetch(status: number, body: unknown): typeof fetch {
  return async () =>
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
}

describe("sendJson", () => {
  it("returns the JSON body on success", async () => {
    const data = await sendJson<{ id: string }>("/api/x", {}, { fetchFn: fakeFetch(201, { id: "1" }) });
    expect(data).toEqual({ id: "1" });
  });

  it("throws ApiError with field errors on 400", async () => {
    const body = { error: "Validation failed", requestId: "r1", fieldErrors: { sku: ["Required"] } };
    const promise = sendJson("/api/x", {}, { fetchFn: fakeFetch(400, body) });
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      status: 400,
      message: "Validation failed",
      requestId: "r1",
      fieldErrors: { sku: ["Required"] },
    });
  });

  it("throws ApiError with a generic message when the body is not the error contract", async () => {
    await expect(
      sendJson("/api/x", {}, { fetchFn: fakeFetch(500, "<html>oops</html>") }),
    ).rejects.toMatchObject({ status: 500, message: "Request failed with status 500" });
  });
});

describe("getJson", () => {
  it("returns the JSON body on success", async () => {
    expect(await getJson("/api/x", fakeFetch(200, { items: [] }))).toEqual({ items: [] });
  });

  it("throws ApiError with the message of the server", async () => {
    const body = { error: "Sign in to continue", requestId: "r1" };
    await expect(getJson("/api/x", fakeFetch(401, body))).rejects.toMatchObject({
      status: 401,
      message: "Sign in to continue",
    });
  });
});
