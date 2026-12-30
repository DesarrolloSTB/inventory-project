import { credentials, status, type ServiceError } from "@grpc/grpc-js";
import { PricingService, type PriceReply, type PricingClient } from "./proto";

const DEADLINE_MS = 2000; // docs/api-contracts/README.md

export type StockItem = { sku: string; stock: number };
export type ValuedItem = StockItem & { priceCents: number | null };

export function createPricingClient(address: string) {
  return new PricingService(address, credentials.createInsecure()) as unknown as PricingClient;
}

export function getPrice(client: PricingClient, sku: string) {
  return new Promise<PriceReply>((resolve, reject) => {
    client.getPrice({ sku }, { deadline: Date.now() + DEADLINE_MS }, (error, reply) => {
      if (error) reject(error);
      else resolve(reply!);
    });
  });
}

/** One GetPrice call per item. An unknown SKU gets a null price; any other error stops the valuation. */
export async function valueInventory(client: PricingClient, items: StockItem[]) {
  const valued: ValuedItem[] = await Promise.all(
    items.map(async (item) => {
      try {
        return { ...item, priceCents: (await getPrice(client, item.sku)).priceCents };
      } catch (error) {
        if ((error as ServiceError).code !== status.NOT_FOUND) throw error;
        return { ...item, priceCents: null };
      }
    }),
  );
  const totalCents = valued.reduce((sum, item) => sum + item.stock * (item.priceCents ?? 0), 0);
  return { items: valued, totalCents };
}
