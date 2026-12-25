import { fileURLToPath } from "node:url";
import { loadPackageDefinition, type Client, type requestCallback, type ServiceClientConstructor } from "@grpc/grpc-js";
import { loadSync } from "@grpc/proto-loader";

export type PriceRequest = { sku: string };
export type PriceReply = { sku: string; priceCents: number; currency: string };

export interface PricingClient extends Client {
  getPrice(request: PriceRequest, options: { deadline: number }, callback: requestCallback<PriceReply>): void;
}

const protoPath = fileURLToPath(new URL("../proto/inventory.proto", import.meta.url));
// int64 arrives as a number: prices in cents are far below the safe integer limit.
const definition = loadSync(protoPath, { longs: Number, defaults: true });
const proto = loadPackageDefinition(definition) as unknown as {
  inventory: { v1: { PricingService: ServiceClientConstructor } };
};

export const PricingService = proto.inventory.v1.PricingService;
