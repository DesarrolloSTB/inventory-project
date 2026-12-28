import { z } from "zod";
import { MAX_INTEGER } from "./list-query";

export const MOVEMENT_TYPES = ["IN", "OUT"] as const;
export const movementTypeSchema = z.enum(MOVEMENT_TYPES, {
  error: "Choose IN or OUT",
});

/**
 * Body of `POST /api/movements` (MovementInput in openapi.yaml).
 *
 * The schema only checks the shape. Whether an OUT leaves enough stock is a
 * business rule checked in the database transaction, which answers 409
 * (docs/architecture/data-model.md, "Atomic stock rule").
 */
export const movementInputSchema = z.strictObject({
  productId: z.uuid("Select a product"),
  type: movementTypeSchema,
  quantity: z
    .number({ error: "Enter a whole number" })
    .int("Enter a whole number")
    .min(1, "Quantity must be at least 1")
    .max(MAX_INTEGER, "Quantity is too large"),
  reason: z
    .string()
    .trim()
    .min(1, "Reason cannot be blank")
    .max(500, "Reason must be 500 characters or less")
    .nullish(),
});

/** `Movement` in openapi.yaml: what the API answers for a movement. */
export const movementSchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  userId: z.uuid(),
  type: movementTypeSchema,
  quantity: z.number().int().min(1),
  reason: z.string().nullish(),
  externalId: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

/** `MovementListItem` in openapi.yaml: a row of `GET /api/movements`, with the names for the history. */
export const movementListItemSchema = movementSchema.extend({
  product: z.object({ sku: z.string(), name: z.string() }),
  user: z.object({ name: z.string() }),
});

export type MovementType = z.infer<typeof movementTypeSchema>;
export type MovementInput = z.infer<typeof movementInputSchema>;
export type Movement = z.infer<typeof movementSchema>;
export type MovementListItem = z.infer<typeof movementListItemSchema>;
