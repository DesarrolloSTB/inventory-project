import { productInputSchema, toFieldErrors, type ProductInput } from "@inventory/schemas";
import { ApiError } from "../../lib/api-client";
import { MOCK_PRODUCTS, delay } from "../../lib/mock-catalog";

export type Product = ProductInput & {
  id: string;
  stock: number;
  minStock: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * Creates a product.
 *
 * TODO(IP-38): replace the body with
 * `return sendJson<Product>("/api/products", input);` (from lib/api-client)
 * once the Route Handler exists. The mock answers like the contract in
 * openapi.yaml: 400 with `fieldErrors` and 409 for a duplicate SKU.
 */
export async function createProduct(input: ProductInput): Promise<Product> {
  await delay();

  // Same check the Route Handler will run (MON-01).
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError(400, "Validation failed", {
      requestId: "mock",
      fieldErrors: toFieldErrors(parsed.error),
    });
  }

  const data = parsed.data;
  if (MOCK_PRODUCTS.some((p) => p.sku.toLowerCase() === data.sku.toLowerCase())) {
    throw new ApiError(409, `A product with SKU ${data.sku} already exists`, {
      requestId: "mock",
    });
  }

  const now = new Date().toISOString();
  const product: Product = {
    ...data,
    id: crypto.randomUUID(),
    stock: 0,
    minStock: data.minStock ?? 0,
    active: data.active ?? true,
    createdAt: now,
    updatedAt: now,
  };
  MOCK_PRODUCTS.push({ id: product.id, sku: product.sku, name: product.name, stock: 0 });
  return product;
}
