import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import {
  createProductMutation,
  deleteProductMutation,
  listCategories,
  listProducts,
  productKeys,
  updateProduct,
  updateProductMutation,
} from "../src/modules/products/api";
import { MOCK_CATEGORIES, MOCK_PRODUCTS, MOCK_SUPPLIERS } from "../src/lib/mock-catalog";

vi.mock("../src/lib/mock-catalog", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/lib/mock-catalog")>();
  return { ...original, delay: () => Promise.resolve() };
});

const newProduct = {
  sku: "IP30-1",
  name: "Monitor stand",
  price: "25.00",
  minStock: 1,
  categoryId: MOCK_CATEGORIES[0]!.value,
  supplierId: MOCK_SUPPLIERS[0]!.value,
};

/** A client with a cached product list, like the /products page after the first load. */
async function clientWithList() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const key = productKeys.list({ page: 1 });
  await queryClient.prefetchQuery({ queryKey: key, queryFn: () => listProducts({ page: 1 }) });
  return { queryClient, key };
}

describe("mock list endpoints (until IP-38)", () => {
  it("returns a page like openapi.yaml", async () => {
    const page = await listProducts();
    expect(page).toMatchObject({ page: 1, pageSize: 20, total: MOCK_PRODUCTS.length });
    expect(page.items[0]).toHaveProperty("stock");
  });

  it("filters by search, category and low stock", async () => {
    expect((await listProducts({ q: "mouse" })).items.map((p) => p.sku)).toEqual(["SKU-002"]);
    const office = MOCK_CATEGORIES[1]!.value;
    expect((await listProducts({ categoryId: office })).items.map((p) => p.sku)).toEqual(["SKU-003"]);
    const low = (await listProducts({ lowStock: true })).items;
    expect(low.every((p) => p.stock <= p.minStock)).toBe(true);
  });

  it("lists the categories", async () => {
    expect((await listCategories()).items).toHaveLength(MOCK_CATEGORIES.length);
  });
});

describe("product mutations invalidate ['products']", () => {
  it("create: the cached list is stale and the refetch shows the new product", async () => {
    const { queryClient, key } = await clientWithList();
    const { mutationFn, onSuccess } = createProductMutation(queryClient);

    await mutationFn(newProduct);
    await onSuccess();

    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
    await queryClient.refetchQueries({ queryKey: productKeys.all });
    const skus = queryClient.getQueryData<{ items: { sku: string }[] }>(key)?.items.map((p) => p.sku);
    expect(skus).toContain("IP30-1");
  });

  it("update: changes the fields but never the stock", async () => {
    const { queryClient, key } = await clientWithList();
    const target = MOCK_PRODUCTS.find((p) => p.sku === "IP30-1")!;
    const { mutationFn, onSuccess } = updateProductMutation(queryClient);

    const updated = await mutationFn({ id: target.id, patch: { name: "Monitor arm" } });
    await onSuccess();

    expect(updated).toMatchObject({ name: "Monitor arm", stock: 0 });
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it("update: answers 409 for an SKU used by another product", async () => {
    const target = MOCK_PRODUCTS.find((p) => p.sku === "IP30-1")!;
    await expect(updateProduct(target.id, { sku: "SKU-001" })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("delete: removes a product without movements", async () => {
    const { queryClient, key } = await clientWithList();
    const target = MOCK_PRODUCTS.find((p) => p.sku === "IP30-1")!;
    const { mutationFn, onSuccess } = deleteProductMutation(queryClient);

    await mutationFn(target.id);
    await onSuccess();

    expect(MOCK_PRODUCTS.some((p) => p.id === target.id)).toBe(false);
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it("delete: answers 409 when the product has movements", async () => {
    const queryClient = new QueryClient();
    const withMovements = MOCK_PRODUCTS.find((p) => p.sku === "SKU-001")!;
    await expect(deleteProductMutation(queryClient).mutationFn(withMovements.id)).rejects.toMatchObject({
      status: 409,
    });
  });

  it("delete: answers 404 for an unknown product", async () => {
    const queryClient = new QueryClient();
    await expect(
      deleteProductMutation(queryClient).mutationFn("00000000-0000-4000-8000-000000000000"),
    ).rejects.toMatchObject({ status: 404 });
  });
});
