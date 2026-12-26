import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { realtimeEventsSchema } from "@inventory/schemas";
import { createSocketToken, movementEvents, sendEvents } from "@/lib/realtime";

const movement = {
  id: "22222222-2222-4222-8222-222222222222",
  productId: "11111111-1111-4111-8111-111111111111",
  quantity: 2,
  createdAt: new Date("2026-12-02T12:00:00Z"),
};

/** The events of a movement of 2 units that leaves `stock`. */
const eventsOf = (type: "IN" | "OUT", stock: number, minStock: number) =>
  movementEvents({ ...movement, type }, { sku: "SKU-001", name: "Keyboard", stock, minStock });
const typesOf = (...args: Parameters<typeof eventsOf>) => eventsOf(...args).map((event) => event.type);

beforeEach(() => {
  vi.stubEnv("REALTIME_URL", "http://realtime.test");
  vi.stubEnv("REALTIME_INTERNAL_SECRET", "change-me");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("movementEvents", () => {
  it("sends stock.low only when the stock crosses the minimum (RF-07)", () => {
    expect(typesOf("OUT", 4, 3)).toEqual(["movement.created"]); // still above
    expect(typesOf("OUT", 3, 3)).toEqual(["movement.created", "stock.low"]); // 5 to 3
    expect(typesOf("OUT", 2, 3)).toEqual(["movement.created", "stock.low"]); // 4 to 2
    expect(typesOf("OUT", 1, 3)).toEqual(["movement.created"]); // 3 to 1: it was already low
    expect(typesOf("IN", 3, 3)).toEqual(["movement.created"]); // it goes up
  });

  it("follows the contract that the realtime service validates", () => {
    const events = eventsOf("OUT", 3, 3);
    expect(realtimeEventsSchema.parse(events)).toEqual(events);
    expect(events[1]).toEqual({
      type: "stock.low",
      occurredAt: "2026-12-02T12:00:00.000Z",
      data: { productId: movement.productId, sku: "SKU-001", name: "Keyboard", stock: 3, minStock: 3 },
    });
  });
});

describe("sendEvents", () => {
  const events = eventsOf("OUT", 3, 3);

  it("sends the events with the internal secret", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchFn);
    await sendEvents(events);
    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toBe("http://realtime.test/events");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer change-me" });
    expect(JSON.parse(String(init?.body))).toEqual(events);
  });

  it("never fails: the movement is already saved", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }));
    await sendEvents(events);
    vi.stubGlobal("fetch", async () => Promise.reject(new Error("no connection")));
    await sendEvents(events);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("does nothing without REALTIME_URL", async () => {
    vi.stubEnv("REALTIME_URL", "");
    const fetchFn = vi.fn();
    vi.stubGlobal("fetch", fetchFn);
    await sendEvents(events);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

it("creates the example token of docs/api-contracts/websocket-events.md", () => {
  expect(createSocketToken(1_796_212_740_000)).toBe(
    "1796212800.fecee6631b440e1e61bcb15c66dbaab1c61e12b6aaae1291f013faa61d9ed020",
  );
});
