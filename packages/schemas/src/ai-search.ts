import { z } from "zod";

/** Body of `POST /api/ai/search` (IP-49). */
export const aiSearchInputSchema = z.strictObject({
  text: z.string().trim().min(1, "Write what you are looking for").max(200, "Use 200 characters or less"),
});

/** The answer: the filters of the product list. An empty text means "no filter". */
export const aiSearchFiltersSchema = z.strictObject({
  q: z.string().trim().max(200),
  categoryId: z.union([z.literal(""), z.uuid()]),
  lowStock: z.boolean(),
});

export type AiSearchInput = z.infer<typeof aiSearchInputSchema>;
export type AiSearchFilters = z.infer<typeof aiSearchFiltersSchema>;
