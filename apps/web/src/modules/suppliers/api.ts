import type { Supplier, SupplierInput } from "@inventory/schemas";
import { sendJson } from "@/lib/api-client";

/** `POST /api/suppliers` */
export function createSupplier(input: SupplierInput) {
  return sendJson<Supplier>("/api/suppliers", input);
}
