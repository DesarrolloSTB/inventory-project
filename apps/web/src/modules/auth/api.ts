import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Page, User, UserPatch } from "@inventory/schemas";
import { getJson, sendJson } from "@/lib/api-client";

const USERS = "users";

export function useUsers(page: number, pageSize: number) {
  return useQuery({
    queryKey: [USERS, page],
    queryFn: () => getJson<Page<User>>(`/api/users?page=${page}&pageSize=${pageSize}`),
    placeholderData: keepPreviousData,
  });
}

/** Creates a user, or changes one when there is an `id`. The list refreshes after it. */
export function useSaveUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: UserPatch }) =>
      id ? sendJson<User>(`/api/users/${id}`, data, { method: "PATCH" }) : sendJson<User>("/api/users", data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [USERS] }),
  });
}
