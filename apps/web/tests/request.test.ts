import { describe, expect, it } from "vitest";
import { z } from "zod";
import { HttpError } from "@/lib/errors";
import { parseJson, readQuery } from "@/lib/request";

const querySchema = z.object({ q: z.string().optional() });
const bodySchema = z.object({
  nested: z.object({
    items: z.array(z.string()),
  }),
});

function expectNullCharError(fn: () => unknown) {
  let caught: unknown;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(HttpError);
  expect(caught).toMatchObject({
    status: 400,
    message: "The text has a character that is not allowed",
  });
}

describe("request null-character guard (IP-38)", () => {
  it("rejects %00 in the query string with 400", () => {
    const request = new Request("http://test/api/products?q=%00");
    expectNullCharError(() => readQuery(request, querySchema));
  });

  it("rejects \\u0000 in a nested JSON body value with 400", () => {
    const raw = '{"nested":{"items":["ok","bad\\u0000"]}}';
    expectNullCharError(() => parseJson(raw, bodySchema));
  });

  it("accepts normal text in query and nested JSON body", () => {
    const request = new Request("http://test/api/products?q=Wireless%20mouse");
    expect(readQuery(request, querySchema)).toEqual({ q: "Wireless mouse" });
    expect(parseJson('{"nested":{"items":["Wireless mouse"]}}', bodySchema)).toEqual({
      nested: { items: ["Wireless mouse"] },
    });
  });
});
