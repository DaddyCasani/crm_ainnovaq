import { api, withQuery } from "@/lib/api";
import { listServices } from "@/features/services/services/services.api";
import type {
  CreateDispatchRequest,
  Dispatch,
  PagedResponse,
} from "@/lib/types";

export type DispatchRow = Dispatch & {
  serviceCode: string;
  serviceName?: string;
  customerId: number;
};

export const dispatchKeys = {
  all: ["dispatches"] as const,
  list: () => [...dispatchKeys.all, "list"] as const,
  byCustomer: (customerId: number) =>
    [...dispatchKeys.all, "customer", customerId] as const,
};

/** GET /dispatches: newest first. One call replaces "one call per service" for a customer. */
export function listDispatches(params?: {
  customerId?: number;
  page?: number;
  size?: number;
}): Promise<PagedResponse<Dispatch>> {
  return api(
    withQuery("/dispatches", {
      customerId: params?.customerId,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })
  );
}

export function listDispatchesByService(serviceId: number): Promise<Dispatch[]> {
  return api(`/services/${serviceId}/dispatches`);
}

export function createDispatch(
  serviceId: number,
  body: CreateDispatchRequest
): Promise<Dispatch> {
  return api(`/services/${serviceId}/dispatch`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Composes from each service's nested list (predates GET /dispatches; see technical debt). */
export async function listAllDispatches(): Promise<DispatchRow[]> {
  const services = await listServices({ size: 100 });
  const groups = await Promise.all(
    services.content.map(async (service) => {
      const items = await listDispatchesByService(service.id);
      return items.map((item) => ({
        ...item,
        serviceCode: service.code,
        serviceName: service.serviceName,
        customerId: service.customerId,
      }));
    })
  );
  return groups.flat().sort((a, b) => b.dispatchedAt.localeCompare(a.dispatchedAt));
}
