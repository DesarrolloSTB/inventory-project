import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  productInputSchema,
  productPatchSchema,
  toFieldErrors,
  type Category,
  type Page,
  type Product,
  type ProductInput,
  type ProductListParams,
  type ProductPatch,
} from "@inventory/schemas";
import { ApiError } from "../../lib/api-client";
import {
  MOCK_CATEGORY_RECORDS,
  MOCK_PRODUCTS,
  PRODUCTS_WITH_MOVEMENTS,
  delay,
} from "../../lib/mock-catalog";

export type { Category, Product, ProductListParams };

/**
 * Query keys (ADR-0005). Every key starts with "products", so
 * `invalidateQueries({ queryKey: ["products"] })` refetches all product lists.
 */
export const productKeys = {
  all: ["products"] as const,
  list: (params: ProductListParams) => ["products", params] as const,
  detail: (id: string) => ["products", id] as const,
  categories: ["categories"] as const,
};

// ---------------------------------------------------------------------------
// Fetchers.
// TODO(IP-38): replace each mock body with the real call from lib/api-client,
// e.g. `getJson<Page<Product>>("/api/products", params)`. The mocks answer like
// openapi.yaml: 400 with `fieldErrors`, 404, and 409 for a duplicate SKU or a
// product that already has movements.
// ---------------------------------------------------------------------------

/** Mock only: `/products?mockError` fails the first load and its automatic retry. */
let simulatedFailures = 0;
function shouldSimulateListError(): boolean {
  if (typeof window === "undefined") return false;
  if (!new URLSearchParams(window.location.search).has("mockError")) return false;
  simulatedFailures += 1;
  return simulatedFailures <= 2;
}

/** `GET /api/products` */
export async function listProducts(params: ProductListParams = {}): Promise<Page<Product>> {
  await delay();
  if (shouldSimulateListError()) {
    throw new ApiError(500, "Simulated server error (mockError)", { requestId: "mock" });
  }

  const { page = 1, pageSize = 20, q, categoryId, lowStock } = params;
  const search = q?.trim().toLowerCase();
  const filtered = MOCK_PRODUCTS.filter(
    (p) =>
      (!search || p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search)) &&
      (!categoryId || p.categoryId === categoryId) &&
      (!lowStock || p.stock <= p.minStock),
  ).sort((a, b) => a.sku.localeCompare(b.sku));

  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize).map((p) => ({ ...p })),
    page,
    pageSize,
    total: filtered.length,
  };
}

/** `GET /api/categories` */
export async function listCategories(): Promise<Page<Category>> {
  await delay(300);
  return {
    items: MOCK_CATEGORY_RECORDS.map((c) => ({ ...c })),
    page: 1,
    pageSize: 100,
    total: MOCK_CATEGORY_RECORDS.length,
  };
}

function validationError(fieldErrors: ReturnType<typeof toFieldErrors>) {
  return new ApiError(400, "Validation failed", { requestId: "mock", fieldErrors });
}

function duplicateSku(sku: string, exceptId?: string) {
  return MOCK_PRODUCTS.some(
    (p) => p.id !== exceptId && p.sku.toLowerCase() === sku.toLowerCase(),
  );
}

function findProduct(id: string): Product {
  const product = MOCK_PRODUCTS.find((p) => p.id === id);
  if (!product) throw new ApiError(404, "Product not found", { requestId: "mock" });
  return product;
}

/** `GET /api/products/{id}` */
export async function getProduct(id: string): Promise<Product> {
  await delay(300);
  return { ...findProduct(id) };
}

/** `POST /api/products` */
export async function createProduct(input: ProductInput): Promise<Product> {
  await delay();

  // Same check the Route Handler will run (MON-01).
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) throw validationError(toFieldErrors(parsed.error));

  const data = parsed.data;
  if (duplicateSku(data.sku)) {
    throw new ApiError(409, `A product with SKU ${data.sku} already exists`, { requestId: "mock" });
  }

  const now = new Date().toISOString();
  const product: Product = {
    ...data,
    id: crypto.randomUUID(),
    stock: 0,
    minStock: data.minStock ?? 0,
    active: data.active ?? true,
    createdAt: now,
    updatedAt: now,
  };
  MOCK_PRODUCTS.push(product);
  return { ...product };
}

/** `PATCH /api/products/{id}` (never changes stock) */
export async function updateProduct(id: string, patch: ProductPatch): Promise<Product> {
  await delay();

  const parsed = productPatchSchema.safeParse(patch);
  if (!parsed.success) throw validationError(toFieldErrors(parsed.error));

  const product = findProduct(id);
  const data = parsed.data;
  if (data.sku && duplicateSku(data.sku, id)) {
    throw new ApiError(409, `A product with SKU ${data.sku} already exists`, { requestId: "mock" });
  }

  Object.assign(product, data, { updatedAt: new Date().toISOString() });
  return { ...product };
}

/** `DELETE /api/products/{id}` */
export async function deleteProduct(id: string): Promise<void> {
  await delay();

  const product = findProduct(id);
  if (PRODUCTS_WITH_MOVEMENTS.has(id)) {
    throw new ApiError(
      409,
      `${product.sku} has stock movements and cannot be deleted. Deactivate it instead.`,
      { requestId: "mock" },
    );
  }
  MOCK_PRODUCTS.splice(MOCK_PRODUCTS.indexOf(product), 1);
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
