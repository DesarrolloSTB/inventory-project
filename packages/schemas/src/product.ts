import { z } from "zod";

/** Same pattern as `ProductInput.price` in docs/api-contracts/openapi.yaml: up to 10 digits and 2 decimals. */
export const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

/**
 * Body of `POST /api/products` (ProductInput in openapi.yaml).
 *
 * Stock is not part of the input: opening stock is an IN movement and the
 * product PATCH never changes stock (docs/architecture/data-model.md).
 * Used by the product form (IP-31) and by the Route Handlers (IP-38, MON-01).
 */
export const productInputSchema = z.strictObject({
  sku: z.string().trim().min(1, "SKU is required"),
  name: z.string().trim().min(1, "Name is required"),
  price: z
    .string()
    .trim()
    .min(1, "Price is required")
    .regex(PRICE_PATTERN, "Use a positive amount with up to 2 decimals, e.g. 12.50"),
  minStock: z
    .number({ error: "Enter a whole number" })
    .int("Enter a whole number")
    .min(0, "Minimum stock cannot be negative")
    .optional(),
  categoryId: z.uuid("Select a category"),
  supplierId: z.uuid("Select a supplier"),
  active: z.boolean().optional(),
});

/** Body of `PATCH /api/products/{id}` (ProductPatch): any field of the input, at least one. */
export const productPatchSchema = productInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Send at least one field to update",
  });

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductPatch = z.infer<typeof productPatchSchema>;
