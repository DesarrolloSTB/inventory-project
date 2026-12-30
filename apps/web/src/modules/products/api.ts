import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/react-query";
import type {
  Category,
  Page,
  Product,
  ProductInput,
  ProductListParams,
  ProductPatch,
  Supplier,
} from "@inventory/schemas";
import { getJson, sendDelete, sendJson } from "../../lib/api-client";

export type { Category, Product, ProductListParams };

/** `PublicProduct` in openapi.yaml: what a visitor without an account can see. */
export type PublicProduct = Pick<Product, "id" | "sku" | "name" | "price" | "stock">;

/**
 * Query keys (ADR-0005). Every key starts with "products", so
 * `invalidateQueries({ queryKey: ["products"] })` refetches all product lists.
 */
export const productKeys = {
  all: ["products"] as const,
  list: (params: ProductListParams) => ["products", params] as const,
  detail: (id: string) => ["products", id] as const,
  publicCatalog: ["public-products", "catalog"] as const,
  categories: ["categories"] as const,
  suppliers: ["suppliers"] as const,
};

// ---------------------------------------------------------------------------
// Calls to the REST API (docs/api-contracts/openapi.yaml).
// ---------------------------------------------------------------------------

export function listProducts(params: ProductListParams = {}) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) query.set(name, String(value));
  }
  return getJson<Page<Product>>(`/api/products?${query}`);
}

export function listPublicProducts() {
  return getJson<Page<PublicProduct>>("/api/public/products?pageSize=100");
}

export function listCategories() {
  return getJson<Page<Category>>("/api/categories?pageSize=100");
}

export function listSuppliers() {
  return getJson<Page<Supplier>>("/api/suppliers?pageSize=100");
}

export function getProduct(id: string) {
  return getJson<Product>(`/api/products/${id}`);
}

export function createProduct(input: ProductInput) {
  return sendJson<Product>("/api/products", input);
}

/** Never changes the stock: only movements do. */
export function updateProduct(id: string, patch: ProductPatch) {
  return sendJson<Product>(`/api/products/${id}`, patch, { method: "PATCH" });
}

export function deleteProduct(id: string) {
  return sendDelete(`/api/products/${id}`);
}

// ---------------------------------------------------------------------------
// Mutation options: one place for "what to call" and "what to invalidate".
// The hooks below use them; tests call them with a plain QueryClient.
// ---------------------------------------------------------------------------

function invalidateProducts(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: productKeys.all });
}

export function createProductMutation(queryClient: QueryClient) {
  return {
    mutationFn: (input: ProductInput) => createProduct(input),
    onSuccess: () => invalidateProducts(queryClient),
  };
}

export function updateProductMutation(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, patch }: { id: string; patch: ProductPatch }) => updateProduct(id, patch),
    onSuccess: () => invalidateProducts(queryClient),
  };
}

export function deleteProductMutation(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => invalidateProducts(queryClient),
  };
}

// ---------------------------------------------------------------------------
// Hooks (Client Components only, ADR-0005).
// ---------------------------------------------------------------------------

/** Query 1: product list. The filters are part of the key. */
export function useProducts(params: ProductListParams = {}) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => listProducts(params),
    // Keeps the old rows on screen while a new search loads.
    placeholderData: keepPreviousData,
  });
}

/** Query 2: categories for the filter, the table and the product form. */
export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: listCategories,
    staleTime: 5 * 60_000,
  });
}

/** Suppliers for the product form. */
export function useSuppliers() {
  return useQuery({
    queryKey: productKeys.suppliers,
    queryFn: listSuppliers,
    staleTime: 5 * 60_000,
  });
}

/** Public catalog of `/catalog-static`: no session. */
export function usePublicProducts() {
  return useQuery({ queryKey: productKeys.publicCatalog, queryFn: listPublicProducts });
}

/** One product, for the detail page. */
export function useProduct(id: string) {
  return useQuery({ queryKey: productKeys.detail(id), queryFn: () => getProduct(id) });
}

export function useCreateProduct() {
  return useMutation(createProductMutation(useQueryClient()));
}

export function useUpdateProduct() {
  return useMutation(updateProductMutation(useQueryClient()));
}

export function useDeleteProduct() {
  return useMutation(deleteProductMutation(useQueryClient()));
}
