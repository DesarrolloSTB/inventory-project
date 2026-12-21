/**
 * In-memory fixtures shaped like docs/api-contracts/openapi.yaml, so the screens
 * can be tried before the Route Handlers exist.
 * TODO(IP-38): delete this file when /api/products, /api/categories and
 * /api/movements are ready.
 */

import type { Category, Product } from "@inventory/schemas";
import type { Option } from "../components/forms/option-select";

const CREATED_AT = "2026-12-01T10:00:00.000Z";

export const MOCK_CATEGORY_RECORDS: Category[] = [
  { id: "5b0c5d1e-2f3a-4b4c-8d5e-6f7a8b9c0d1e", name: "Electronics", createdAt: CREATED_AT },
  { id: "6c1d6e2f-3a4b-4c5d-9e6f-7a8b9c0d1e2f", name: "Office supplies", createdAt: CREATED_AT },
  { id: "7d2e7f3a-4b5c-4d6e-af7a-8b9c0d1e2f3a", name: "Cleaning", createdAt: CREATED_AT },
];

export const MOCK_CATEGORIES: readonly Option[] = MOCK_CATEGORY_RECORDS.map((c) => ({
  value: c.id,
  label: c.name,
}));

export const MOCK_SUPPLIERS: readonly Option[] = [
  { value: "8e3f8a4b-5c6d-4e7f-8a8b-9c0d1e2f3a4b", label: "TecnoAndes S.A." },
  { value: "9f4a9b5c-6d7e-4f8a-9b9c-0d1e2f3a4b5c", label: "Papelería Central" },
];

const [electronics, office] = MOCK_CATEGORY_RECORDS as [Category, Category, Category];
const [tecno, papeleria] = MOCK_SUPPLIERS as [Option, Option];

function fixture(
  values: Pick<Product, "id" | "sku" | "name" | "price" | "minStock" | "stock" | "categoryId" | "supplierId">,
): Product {
  return { ...values, active: true, createdAt: CREATED_AT, updatedAt: CREATED_AT };
}

/** Products with their current stock; OUT movements check against it. */
export const MOCK_PRODUCTS: Product[] = [
  fixture({
    id: "1a5b0c6d-7e8f-4a9b-8c0d-1e2f3a4b5c6d",
    sku: "SKU-001",
    name: "USB-C cable",
    price: "8.50",
    minStock: 5,
    stock: 25,
    categoryId: electronics.id,
    supplierId: tecno.value,
  }),
  fixture({
    id: "2b6c1d7e-8f9a-4b0c-9d1e-2f3a4b5c6d7e",
    sku: "SKU-002",
    name: "Wireless mouse",
    price: "19.90",
    minStock: 5,
    stock: 4,
    categoryId: electronics.id,
    supplierId: tecno.value,
  }),
  fixture({
    id: "3c7d2e8f-9a0b-4c1d-ae2f-3a4b5c6d7e8f",
    sku: "SKU-003",
    name: "A4 paper (500)",
    price: "5.25",
    minStock: 10,
    stock: 0,
    categoryId: office.id,
    supplierId: papeleria.value,
  }),
];

/**
 * Products that already have movements. The database restricts deleting them,
 * so the mock DELETE answers 409 like the contract.
 */
export const PRODUCTS_WITH_MOVEMENTS = new Set<string>([
  "1a5b0c6d-7e8f-4a9b-8c0d-1e2f3a4b5c6d",
  "2b6c1d7e-8f9a-4b0c-9d1e-2f3a4b5c6d7e",
]);

export function productOptions(): Option[] {
  return MOCK_PRODUCTS.map((p) => ({ value: p.id, label: `${p.sku} · ${p.name} (stock ${p.stock})` }));
}

export function delay(ms = 600) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
