import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Page, Supplier, SupplierInput } from "@inventory/schemas";
import { deleteResource, getJson, sendJson } from "@/lib/api-client";

const URL = "/api/suppliers";
const SUPPLIERS = "suppliers";

export function useSupplierList(page: number, pageSize: number) {
  return useQuery({
    queryKey: [SUPPLIERS, { page, pageSize }],
    queryFn: () => getJson<Page<Supplier>>(`${URL}?page=${page}&pageSize=${pageSize}`),
    placeholderData: keepPreviousData,
  });
}

/** Creates a supplier, or changes one when there is an `id`. The lists refresh after it. */
export function useSaveSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: SupplierInput }) =>
      id ? sendJson<Supplier>(`${URL}/${id}`, data, { method: "PATCH" }) : sendJson<Supplier>(URL, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SUPPLIERS] }),
  });
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteResource(`${URL}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SUPPLIERS] }),
  });
}
