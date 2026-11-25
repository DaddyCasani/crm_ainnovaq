import { api, withQuery } from "@/lib/api";
import type {
  AuditLogEntry,
  ContactHistory,
  CreateContactHistoryRequest,
  Customer,
  PagedResponse,
  UpdateCustomerRequest,
  CreateCustomerRequest,
} from "@/lib/types";

export const customerKeys = {
  all: ["customers"] as const,
  // The key holds every parameter that changes the response (filter AND page size); otherwise two
  // screens asking different things would overwrite each other's cache. `list()` with no
  // argument is still a valid prefix to invalidate every list at once.
  list: (filters?: { active?: boolean; size?: number }) =>
    [...customerKeys.all, "list", filters ?? {}] as const,
  // Under `all` on purpose: any mutation that invalidates ["customers"] also refreshes the counts.
  count: (filters?: { active?: boolean }) =>
    [...customerKeys.all, "count", filters ?? {}] as const,
  detail: (id: number) => [...customerKeys.all, "detail", id] as const,
  contactHistory: (id: number) =>
    [...customerKeys.all, "contact-history", id] as const,
  auditLog: (id: number) => [...customerKeys.all, "audit-log", id] as const,
};

export function createCustomer(body: CreateCustomerRequest): Promise<Customer> {
  return api("/customers", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function listCustomers(params?: {
  active?: boolean;
  page?: number;
  size?: number;
}): Promise<PagedResponse<Customer>> {
  return api(
    withQuery("/customers", {
      active: params?.active,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })
  );
}

/**
 * How many customers match, WITHOUT downloading them: ask for a page of 1 and read the total
 * the database already computed. The cost does not depend on how many customers exist, and the
 * server's max page size (100) cannot distort it (counting `content.length` would).
 */
export async function countCustomers(filters?: { active?: boolean }): Promise<number> {
  const page = await listCustomers({ active: filters?.active, page: 0, size: 1 });
  return page.totalElements;
}

export function getCustomer(id: number): Promise<Customer> {
  return api(`/customers/${id}`);
}

export function updateCustomer(
  id: number,
  body: UpdateCustomerRequest
): Promise<Customer> {
  return api(`/customers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function changeCustomerStatus(
  id: number,
  active: boolean
): Promise<Customer> {
  return api(`/customers/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}

export function listContactHistory(customerId: number): Promise<ContactHistory[]> {
  return api(`/customers/${customerId}/contact-history`);
}

export function createContactHistory(
  customerId: number,
  body: CreateContactHistoryRequest
): Promise<ContactHistory> {
  return api(`/customers/${customerId}/contact-history`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function listAuditLog(customerId: number): Promise<AuditLogEntry[]> {
  return api(`/customers/${customerId}/audit-log`);
}

export function updateContactHistory(
  customerId: number,
  id: number,
  body: CreateContactHistoryRequest
): Promise<ContactHistory> {
  return api(`/customers/${customerId}/contact-history/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function deleteContactHistory(
  customerId: number,
  id: number
): Promise<void> {
  return api(`/customers/${customerId}/contact-history/${id}`, {
    method: "DELETE",
  });
}
