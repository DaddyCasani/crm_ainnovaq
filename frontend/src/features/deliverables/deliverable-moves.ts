import type { DeliverableStatus } from "@/lib/types";

export type DeliverableMove = {
  to: DeliverableStatus;
  label: string;
};

/**
 * The moves a person can make by hand from each status. Mirrors the backend's manual
 * transitions (DeliverableService): the UI offers only what will work, and the backend's 409
 * stays as the safety net (e.g. someone else moved the card first).
 *
 * - SENT is never a target: only dispatching a deliverable sets it.
 * - IN_REVIEW can go back to PENDING_GENERATION ("review rejected, regenerate").
 * - SIGNED is terminal: no moves.
 */
const MOVES: Record<DeliverableStatus, DeliverableMove[]> = {
  PENDING_GENERATION: [{ to: "IN_REVIEW", label: "Mover a En revisión" }],
  IN_REVIEW: [{ to: "PENDING_GENERATION", label: "Mover a Pendientes por generar" }],
  SENT: [{ to: "SIGNED", label: "Marcar como firmado" }],
  SIGNED: [],
};

export function availableMoves(status: DeliverableStatus): DeliverableMove[] {
  return MOVES[status];
}

/** SENT / SIGNED already went out to the client: the file cannot be rewritten or removed. */
export function canEditContent(status: DeliverableStatus): boolean {
  return status === "PENDING_GENERATION" || status === "IN_REVIEW";
}
