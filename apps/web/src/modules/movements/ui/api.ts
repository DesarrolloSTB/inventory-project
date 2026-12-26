import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Movement, MovementInput, MovementListItem, Page, Product } from "@inventory/schemas";
import { getJson, sendJson } from "@/lib/api-client";

const URL = "/api/movements";
const MOVEMENTS = "movements";
const PRODUCTS = "products";
const MAX_PAGE_SIZE = 100;

export function useMovementList(page: number, pageSize: number) {
  return useQuery({
    queryKey: [MOVEMENTS, { page, pageSize }],
    queryFn: () => getJson<Page<MovementListItem>>(`${URL}?page=${page}&pageSize=${pageSize}`),
    placeholderData: keepPreviousData,
  });
}

/** Every active product, for the select of the form. The API gives at most 100 in each page. */
export async function listActiveProducts(): Promise<Product[]> {
  const products: Product[] = [];
  for (let page = 1, total = 1; (page - 1) * MAX_PAGE_SIZE < total; page++) {
    const answer = await getJson<Page<Product>>(`/api/products?page=${page}&pageSize=${MAX_PAGE_SIZE}`);
    products.push(...answer.items);
    total = answer.total;
  }
  return products.filter((product) => product.active);
}

/** The options show the stock, so they are asked again each time the form opens. */
export function useActiveProducts() {
  return useQuery({ queryKey: [PRODUCTS, "active"], queryFn: listActiveProducts, staleTime: 0 });
}

/** `POST /api/movements`. Answers 409 when an OUT is larger than the stock. */
export function createMovement(input: MovementInput) {
  return sendJson<Movement>(URL, input);
}

/** Registers a movement. It also changes the stock, so the product queries refresh too (ADR-0005). */
export function useCreateMovement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMovement,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [MOVEMENTS] }),
        queryClient.invalidateQueries({ queryKey: [PRODUCTS] }),
      ]),
  });
}
