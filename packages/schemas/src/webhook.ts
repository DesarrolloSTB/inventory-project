import { z } from "zod";
import { movementInputSchema } from "./movement";

/** Body of `POST /api/webhooks/supplier` (docs/api-contracts/webhook-supplier.md). */
export const supplierDeliverySchema = z.strictObject({
  eventId: z.string().trim().min(1, "eventId is required").max(200, "eventId is too long"),
  type: z.literal("delivery.confirmed"),
  productId: movementInputSchema.shape.productId,
  quantity: movementInputSchema.shape.quantity,
});

export type SupplierDelivery = z.infer<typeof supplierDeliverySchema>;
