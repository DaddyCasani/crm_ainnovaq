import { api, withQuery } from "@/lib/api";
import type { CreateUserRequest, PagedResponse, User } from "@/lib/types";

export const userKeys = {
  all: ["users"] as const,
  list: (params?: { search?: string; page?: number; size?: number }) =>
    [...userKeys.all, "list", params ?? {}] as const,
};

export function listUsers(params?: {
  search?: string;
  page?: number;
  size?: number;
}): Promise<PagedResponse<User>> {
  return api(
    withQuery("/users", {
      search: params?.search,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })
  );
}

export function createUser(body: CreateUserRequest): Promise<User> {
  return api("/users", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function changeUserStatus(id: number, active: boolean): Promise<User> {
  return api(`/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}
