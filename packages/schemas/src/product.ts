import { z } from "zod";
import { MAX_INTEGER } from "./list-query";
import { atLeastOneField } from "./patch";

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
    .max(MAX_INTEGER, "Minimum stock is too large")
    .optional(),
  categoryId: z.uuid("Select a category"),
  supplierId: z.uuid("Select a supplier"),
  active: z.boolean().optional(),
});

/** Body of `PATCH /api/products/{id}` (ProductPatch): any field of the input, at least one. */
export const productPatchSchema = atLeastOneField(productInputSchema.partial());

/** Arguments of the GraphQL mutation `updateMinStock` (schema.graphql, IP-41). */
export const updateMinStockSchema = z.strictObject({
  productId: z.uuid("The id is not valid"),
  minStock: productInputSchema.shape.minStock.unwrap(),
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductPatch = z.infer<typeof productPatchSchema>;

/** `Product` in openapi.yaml: what the API answers for a product. */
export const productSchema = z.object({
  id: z.uuid(),
  sku: z.string().min(1),
  name: z.string().min(1),
  price: z.string().regex(PRICE_PATTERN),
  minStock: z.number().int().min(0),
  categoryId: z.uuid(),
  supplierId: z.uuid(),
  active: z.boolean(),
  stock: z.number().int().min(0),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** `Category` in openapi.yaml. */
export const categorySchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  createdAt: z.iso.datetime(),
});

/** `CategoryListItem` in openapi.yaml: one row of `GET /api/categories`. */
export const categoryListItemSchema = categorySchema.extend({ productCount: z.number().int().min(0) });

/** Paged list answer used by `GET /api/products`, `GET /api/categories`, etc. */
export function pageSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    total: z.number().int().min(0),
  });
}

/** Query parameters of `GET /api/products`. */
export type ProductListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  categoryId?: string;
  lowStock?: boolean;
};

export type Product = z.infer<typeof productSchema>;
export type Category = z.infer<typeof categorySchema>;
export type CategoryListItem = z.infer<typeof categoryListItemSchema>;
export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };
