import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Category, CategoryInput, CategoryListItem, Page } from "@inventory/schemas";
import { getJson, sendDelete, sendJson } from "@/lib/api-client";

const URL = "/api/categories";
const CATEGORIES = "categories";

export function useCategoryList(page: number, pageSize: number) {
  return useQuery({
    queryKey: [CATEGORIES, { page, pageSize }],
    queryFn: () => getJson<Page<CategoryListItem>>(`${URL}?page=${page}&pageSize=${pageSize}`),
    placeholderData: keepPreviousData,
    staleTime: 0, // productCount changes in the product screens too
  });
}

/** Creates a category, or renames one when there is an `id`. The lists refresh after it. */
export function useSaveCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CategoryInput }) =>
      id ? sendJson<Category>(`${URL}/${id}`, data, { method: "PATCH" }) : sendJson<Category>(URL, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [CATEGORIES] }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sendDelete(`${URL}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [CATEGORIES] }),
  });
}
