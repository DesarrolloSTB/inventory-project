import { status, type ServiceError } from "@grpc/grpc-js";
import { createPricingClient, valueInventory, type StockItem } from "./valuation";

const PRICING_ADDRESS = process.env.PRICING_ADDRESS ?? "localhost:50051";

/** Stock known by stock-service. SKU-999 has no price on purpose, to show NOT_FOUND. */
const STOCK: StockItem[] = [
  { sku: "SKU-001", stock: 25 },
  { sku: "SKU-002", stock: 4 },
  { sku: "SKU-007", stock: 45 },
  { sku: "SKU-017", stock: 7 },
  { sku: "SKU-999", stock: 3 },
];

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const client = createPricingClient(PRICING_ADDRESS);

try {
  const { items, totalCents } = await valueInventory(client, STOCK);
  for (const { sku, stock, priceCents } of items) {
    console.log(priceCents === null ? `${sku}  NOT_FOUND, not counted` : `${sku}  ${stock} x ${usd(priceCents)} = ${usd(stock * priceCents)}`);
  }
  console.log(`Inventory value: ${usd(totalCents)}`);
} catch (error) {
  const { code, details } = error as ServiceError;
  console.error(`pricing-service failed: ${status[code]} ${details}`);
  process.exitCode = 1;
} finally {
  client.close();
}
