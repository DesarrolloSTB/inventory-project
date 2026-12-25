import { z } from "zod";
import { atLeastOneField } from "./patch";

/** Body of `POST /api/suppliers` (SupplierInput in openapi.yaml). Only the name is required. */
export const supplierInputSchema = z.strictObject({
  name: z.string().trim().min(1, "Name is required"),
  email: z.email("Enter a valid email, e.g. sales@company.com").nullish(),
  phone: z.string().trim().nullish(),
  /** Tax ID. A string, because it can start with zero. */
  ruc: z.string().trim().min(1, "RUC cannot be blank").nullish(),
});

/** Body of `PATCH /api/suppliers/{id}` (SupplierPatch). */
export const supplierPatchSchema = atLeastOneField(supplierInputSchema.partial());

/** `Supplier` in openapi.yaml: what the API answers for a supplier. */
export const supplierSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  email: z.email().nullish(),
  phone: z.string().nullish(),
  ruc: z.string().min(1).nullish(),
  createdAt: z.iso.datetime(),
});

export type SupplierInput = z.infer<typeof supplierInputSchema>;
export type SupplierPatch = z.infer<typeof supplierPatchSchema>;
export type Supplier = z.infer<typeof supplierSchema>;
