import { readFileSync } from "node:fs";
import { Server, ServerCredentials, status } from "@grpc/grpc-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPricingServer } from "../src/pricing-service";
import type { PricingClient } from "../src/proto";
import { createPricingClient, getPrice, valueInventory } from "../src/valuation";

let server: Server;
let client: PricingClient;

beforeAll(async () => {
  server = createPricingServer();
  const port = await new Promise<number>((resolve, reject) => {
    // Port 0: the system picks a free one.
    server.bindAsync("127.0.0.1:0", ServerCredentials.createInsecure(), (error, p) => (error ? reject(error) : resolve(p)));
  });
  client = createPricingClient(`127.0.0.1:${port}`);
});

afterAll(() => {
  client.close();
  server.forceShutdown();
});

describe("PricingService", () => {
  it("returns the price in cents", async () => {
    expect(await getPrice(client, "SKU-001")).toEqual({ sku: "SKU-001", priceCents: 850, currency: "USD" });
  });

  it("answers NOT_FOUND for an unknown SKU", async () => {
    await expect(getPrice(client, "SKU-999")).rejects.toMatchObject({ code: status.NOT_FOUND });
  });

  it("answers INVALID_ARGUMENT for a blank SKU", async () => {
    await expect(getPrice(client, "  ")).rejects.toMatchObject({ code: status.INVALID_ARGUMENT });
  });
});

describe("valueInventory", () => {
  it("adds stock x price and leaves unknown SKUs out", async () => {
    const result = await valueInventory(client, [
      { sku: "SKU-001", stock: 2 },
      { sku: "SKU-007", stock: 10 },
      { sku: "SKU-999", stock: 5 },
    ]);
    expect(result.totalCents).toBe(2 * 850 + 10 * 525);
    expect(result.items[2]?.priceCents).toBeNull();
  });

  it("fails when the pricing service is down", async () => {
    const offline = createPricingClient("127.0.0.1:1");
    await expect(valueInventory(offline, [{ sku: "SKU-001", stock: 1 }])).rejects.toMatchObject({ code: status.UNAVAILABLE });
    offline.close();
  });
});

it("uses the same contract as docs/api-contracts", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  expect(read("../proto/inventory.proto")).toBe(read("../../../docs/api-contracts/inventory.proto"));
});
