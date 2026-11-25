import { api, withQuery } from "@/lib/api";
import type {
  Deliverable,
  DeliverableBoardItem,
  DeliverableStatus,
  PagedResponse,
} from "@/lib/types";

export const deliverableKeys = {
  all: ["deliverables"] as const,
  // One entry per pipeline column, so each column loads, fails and refreshes on its own.
  list: (status?: DeliverableStatus) =>
    [...deliverableKeys.all, "list", status ?? "all"] as const,
};

/** GET /deliverables: newest first. Its totalElements is the counter of a pipeline column. */
export function listDeliverables(params?: {
  status?: DeliverableStatus;
  page?: number;
  size?: number;
}): Promise<PagedResponse<DeliverableBoardItem>> {
  return api(
    withQuery("/deliverables", {
      status: params?.status,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })
  );
}

/**
 * PATCH /deliverables/{id}/status. The backend only allows some moves and answers 409 (with a
 * Spanish message) for the rest; SENT can never be requested by hand.
 */
export function changeDeliverableStatus(
  id: number,
  status: DeliverableStatus
): Promise<Deliverable> {
  return api(`/deliverables/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function updateDeliverable(
  id: number,
  body: { type: Deliverable["type"]; fileName: string; fileUrl: string }
): Promise<Deliverable> {
  return api(`/deliverables/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteDeliverable(id: number): Promise<void> {
  return api(`/deliverables/${id}`, { method: "DELETE" });
}
