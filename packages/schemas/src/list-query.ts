import { z } from "zod";

/** Largest value of a PostgreSQL `integer` column. */
export const MAX_INTEGER = 2_147_483_647;

/** `page` and `pageSize` of every list in openapi.yaml. They arrive as text in the URL. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_INTEGER).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/** Query of `GET /api/products`: also search, category and low stock (RF-05). */
export const productQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().optional(),
  categoryId: z.uuid("Select a category").optional(),
  lowStock: z.stringbool({ truthy: ["true"], falsy: ["false"] }).optional(),
});

export type PageQuery = z.infer<typeof pageQuerySchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
