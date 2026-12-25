import type { Supplier, SupplierInput } from "@inventory/schemas";
import { sendJson } from "@/lib/api-client";

/** `POST /api/suppliers`. The Route Handler comes with IP-38. */
export function createSupplier(input: SupplierInput) {
  return sendJson<Supplier>("/api/suppliers", input);
}
