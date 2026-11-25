import type { DeliverableStatus, DeliverableType } from "@/lib/types";

const TYPE_LABEL: Record<DeliverableType, string> = {
  CAD_PLAN: "Plano CAD",
  VR_MODEL_360: "Modelo VR 360°",
  SUNARP_FILE: "Expediente SUNARP",
  MUNICIPAL_LICENSE: "Licencia municipal",
  OTHER: "Otro",
};

export const DELIVERABLE_TYPES: DeliverableType[] = [
  "CAD_PLAN",
  "VR_MODEL_360",
  "SUNARP_FILE",
  "MUNICIPAL_LICENSE",
  "OTHER",
];

// Same words as the backend's 409 messages, so the card and the error read the same.
const STATUS_LABEL: Record<DeliverableStatus, string> = {
  PENDING_GENERATION: "Pendiente de generación",
  IN_REVIEW: "En revisión",
  SENT: "Enviado",
  SIGNED: "Firmado",
};

export function deliverableTypeLabel(type: DeliverableType): string {
  return TYPE_LABEL[type];
}

export function deliverableStatusLabel(status: DeliverableStatus): string {
  return STATUS_LABEL[status];
}
