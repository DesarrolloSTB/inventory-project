import { Server, status, type handleUnaryCall } from "@grpc/grpc-js";
import { PricingService, type PriceReply, type PriceRequest } from "./proto";

/** Prices in USD cents. Same SKUs and prices as the demo seed of packages/db. */
const PRICES = new Map([
  ["SKU-001", 850],
  ["SKU-002", 1990],
  ["SKU-007", 525],
  ["SKU-017", 8900],
]);

const getPrice: handleUnaryCall<PriceRequest, PriceReply> = (call, callback) => {
  const sku = call.request.sku.trim();
  if (!sku) return callback({ code: status.INVALID_ARGUMENT, details: "SKU is required" });

  const priceCents = PRICES.get(sku);
  if (priceCents === undefined) return callback({ code: status.NOT_FOUND, details: `Unknown SKU ${sku}` });

  callback(null, { sku, priceCents, currency: "USD" });
};

export function createPricingServer() {
  const server = new Server();
  server.addService(PricingService.service, { getPrice });
  return server;
}
