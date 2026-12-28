import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMovement } from "../src/modules/movements/ui/api";
import {
  createProductMutation,
  deleteProductMutation,
  listCategories,
  listProducts,
  listSuppliers,
  productKeys,
  updateProductMutation,
} from "../src/modules/products/api";

const ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";
const input = { sku: "NEW-1", name: "Keyboard", price: "30.00", categoryId: ID, supplierId: ID };

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);

function answer(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(body ? JSON.stringify(body) : null, { status }));
}

/** What the last call sent: method, URL and body. */
function lastCall() {
  const [url, init] = fetchMock.mock.lastCall!;
  return [init?.method ?? "GET", url, init?.body ? JSON.parse(String(init.body)) : undefined];
}

describe("calls to the REST API", () => {
  it("sends only the filters in use", async () => {
    answer(200, { items: [] });
    await listProducts({ page: 2, pageSize: 20, q: "usb & hdmi", lowStock: true, categoryId: undefined });
    expect(lastCall()).toEqual(["GET", "/api/products?page=2&pageSize=20&q=usb+%26+hdmi&lowStock=true", undefined]);
  });

  it("asks for the options of the product form", async () => {
    answer(200, { items: [] });
    await listCategories();
    expect(lastCall()[1]).toBe("/api/categories?pageSize=100");
    answer(200, { items: [] });
    await listSuppliers();
    expect(lastCall()[1]).toBe("/api/suppliers?pageSize=100");
  });

  it("registers a movement and passes the 409 of the server to the form", async () => {
    const movement = { productId: ID, type: "OUT", quantity: 9 } as const;
    answer(409, { error: "Not enough stock: 4 available", requestId: "r1" });
    await expect(createMovement(movement)).rejects.toMatchObject({
      status: 409,
      message: "Not enough stock: 4 available",
    });
    expect(lastCall()).toEqual(["POST", "/api/movements", movement]);
  });
});

describe("product mutations invalidate ['products']", () => {
  const key = productKeys.list({ page: 1 });
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    queryClient.setQueryData(key, { items: [] }); // the list is already on the screen
  });

  const isStale = () => queryClient.getQueryState(key)?.isInvalidated;

  it("create", async () => {
    const { mutationFn, onSuccess } = createProductMutation(queryClient);
    answer(201, { id: ID });
    await mutationFn(input);
    expect(lastCall()).toEqual(["POST", "/api/products", input]);
    expect(isStale()).toBe(false);
    await onSuccess();
    expect(isStale()).toBe(true);
  });

  it("update", async () => {
    const { mutationFn, onSuccess } = updateProductMutation(queryClient);
    answer(200, { id: ID });
    await mutationFn({ id: ID, patch: { name: "Mouse" } });
    expect(lastCall()).toEqual(["PATCH", `/api/products/${ID}`, { name: "Mouse" }]);
    await onSuccess();
    expect(isStale()).toBe(true);
  });

  it("delete: 204 has no body, and 409 is an error", async () => {
    const { mutationFn, onSuccess } = deleteProductMutation(queryClient);
    answer(204);
    await mutationFn(ID);
    expect(lastCall()).toEqual(["DELETE", `/api/products/${ID}`, undefined]);
    await onSuccess();
    expect(isStale()).toBe(true);
    answer(409, { error: "The product has stock movements. Deactivate it instead.", requestId: "r1" });
    await expect(mutationFn(ID)).rejects.toMatchObject({ status: 409 });
  });
});
