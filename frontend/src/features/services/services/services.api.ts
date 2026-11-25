import { api, withQuery } from "@/lib/api";
import type {
  ContractedService,
  CreateDeliverableRequest,
  Deliverable,
  PagedResponse,
  ServiceStatus,
} from "@/lib/types";

export const serviceKeys = {
  all: ["services"] as const,
  list: (filters?: {
    customerId?: number;
    status?: ServiceStatus;
    mine?: boolean;
    size?: number;
  }) => [...serviceKeys.all, "list", filters ?? {}] as const,
  count: (status?: ServiceStatus) => [...serviceKeys.all, "count", status ?? "all"] as const,
  deliverables: (serviceId: number) =>
    [...serviceKeys.all, "deliverables", serviceId] as const,
};

export function listServices(params?: {
  status?: ServiceStatus;
  customerId?: number;
  mine?: boolean;
  page?: number;
  size?: number;
}): Promise<PagedResponse<ContractedService>> {
  return api(
    withQuery("/services", {
      status: params?.status,
      customerId: params?.customerId,
      mine: params?.mine ? true : undefined,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
      sort: "id,desc",
    })
  );
}

export async function countServices(status?: ServiceStatus): Promise<number> {
  const page = await listServices({ status, page: 0, size: 1 });
  return page.totalElements;
}

export function updateServiceStatus(
  id: number,
  status: ServiceStatus
): Promise<ContractedService> {
  return api(`/services/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function takeService(id: number): Promise<ContractedService> {
  return api(`/services/${id}/take`, { method: "PATCH" });
}

export function assignService(id: number, userId: number): Promise<ContractedService> {
  return api(`/services/${id}/assign`, {
    method: "PATCH",
    body: JSON.stringify({ userId }),
  });
}

export function createService(
  customerId: number,
  body: { serviceName: string; businessDaysToComplete: number }
): Promise<ContractedService> {
  return api("/services", {
    method: "POST",
    body: JSON.stringify({ customerId, ...body }),
  });
}

export function listDeliverables(serviceId: number): Promise<Deliverable[]> {
  return api(`/services/${serviceId}/deliverables`);
}

export function createDeliverable(
  serviceId: number,
  body: CreateDeliverableRequest
): Promise<Deliverable> {
  return api(`/services/${serviceId}/deliverables`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}
