import { movementInputSchema, toFieldErrors, type MovementInput } from "@inventory/schemas";
import { ApiError } from "../../lib/api-client";
import { MOCK_PRODUCTS, PRODUCTS_WITH_MOVEMENTS, delay } from "../../lib/mock-catalog";

export type Movement = MovementInput & {
  id: string;
  userId: string;
  createdAt: string;
};

/**
 * Registers a stock movement.
 *
 * TODO(IP-38): replace the body with
 * `return sendJson<Movement>("/api/movements", input);` (from lib/api-client)
 * once the Route Handler exists. The mock follows the "Atomic stock rule" in
 * docs/architecture/data-model.md: 404 for an unknown product and 409 when an
 * OUT is larger than the stock.
 */
export async function createMovement(input: MovementInput): Promise<Movement> {
  await delay();

  const parsed = movementInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError(400, "Validation failed", {
      requestId: "mock",
      fieldErrors: toFieldErrors(parsed.error),
    });
  }

  const data = parsed.data;
  const product = MOCK_PRODUCTS.find((p) => p.id === data.productId);
  if (!product) {
    throw new ApiError(404, "Product not found", {
      requestId: "mock",
      fieldErrors: { productId: ["Product not found"] },
    });
  }
  if (data.type === "OUT" && data.quantity > product.stock) {
    throw new ApiError(409, `Not enough stock: ${product.stock} available`, {
      requestId: "mock",
    });
  }

  product.stock += data.type === "IN" ? data.quantity : -data.quantity;
  product.updatedAt = new Date().toISOString();
  PRODUCTS_WITH_MOVEMENTS.add(product.id);
  return {
    ...data,
    id: crypto.randomUUID(),
    userId: "mock-user",
    createdAt: new Date().toISOString(),
  };
}
