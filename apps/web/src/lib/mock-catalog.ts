/**
 * In-memory sample data so the forms can be tried before the Route Handlers exist.
 * TODO(IP-38): delete this file when /api/products and /api/movements are ready.
 */

import type { Option } from "../components/forms/option-select";

export const MOCK_CATEGORIES: readonly Option[] = [
  { value: "5b0c5d1e-2f3a-4b4c-8d5e-6f7a8b9c0d1e", label: "Electronics" },
  { value: "6c1d6e2f-3a4b-4c5d-9e6f-7a8b9c0d1e2f", label: "Office supplies" },
  { value: "7d2e7f3a-4b5c-4d6e-af7a-8b9c0d1e2f3a", label: "Cleaning" },
];

export const MOCK_SUPPLIERS: readonly Option[] = [
  { value: "8e3f8a4b-5c6d-4e7f-8a8b-9c0d1e2f3a4b", label: "TecnoAndes S.A." },
  { value: "9f4a9b5c-6d7e-4f8a-9b9c-0d1e2f3a4b5c", label: "Papelería Central" },
];

export type MockProduct = { id: string; sku: string; name: string; stock: number };

/** Products with their current stock; OUT movements check against it. */
export const MOCK_PRODUCTS: MockProduct[] = [
  { id: "1a5b0c6d-7e8f-4a9b-8c0d-1e2f3a4b5c6d", sku: "SKU-001", name: "USB-C cable", stock: 25 },
  { id: "2b6c1d7e-8f9a-4b0c-9d1e-2f3a4b5c6d7e", sku: "SKU-002", name: "Wireless mouse", stock: 4 },
  { id: "3c7d2e8f-9a0b-4c1d-ae2f-3a4b5c6d7e8f", sku: "SKU-003", name: "A4 paper (500)", stock: 0 },
];

export function productOptions(): Option[] {
  return MOCK_PRODUCTS.map((p) => ({ value: p.id, label: `${p.sku} · ${p.name} (stock ${p.stock})` }));
}

export function delay(ms = 600) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
