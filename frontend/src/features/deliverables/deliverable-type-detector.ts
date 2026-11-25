import type { DeliverableType } from "@/lib/types";

export function detectDeliverableType(fileName: string): DeliverableType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".dwg") || lower.endsWith(".dxf")) {
    return "CAD_PLAN";
  }
  if (
    lower.includes("licencia") ||
    lower.includes("permiso") ||
    lower.includes("resolucion") ||
    lower.includes("municipal")
  ) {
    return "MUNICIPAL_LICENSE";
  }
  if (
    lower.includes("sunarp") ||
    lower.includes("memoria") ||
    lower.includes("partida") ||
    lower.includes("informe") ||
    lower.endsWith(".pdf") ||
    lower.endsWith(".doc") ||
    lower.endsWith(".docx")
  ) {
    return "SUNARP_FILE";
  }
  if (
    lower.endsWith(".obj") ||
    lower.endsWith(".fbx") ||
    lower.endsWith(".skp") ||
    lower.endsWith(".3ds") ||
    lower.endsWith(".dae") ||
    lower.includes("vr") ||
    lower.includes("360") ||
    lower.includes("render")
  ) {
    return "VR_MODEL_360";
  }
  return "OTHER";
}
