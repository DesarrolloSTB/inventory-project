import { z } from "zod";
import { atLeastOneField } from "./patch";

/** Body of `POST /api/categories` (CategoryInput in openapi.yaml). */
export const categoryInputSchema = z.strictObject({
  name: z.string().trim().min(1, "Name is required"),
});

/** Body of `PATCH /api/categories/{id}` (CategoryPatch). */
export const categoryPatchSchema = atLeastOneField(categoryInputSchema.partial());

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryPatch = z.infer<typeof categoryPatchSchema>;
