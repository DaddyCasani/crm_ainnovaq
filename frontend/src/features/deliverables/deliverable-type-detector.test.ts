import { describe, expect, it } from "vitest";
import { detectDeliverableType } from "./deliverable-type-detector";

describe("detectDeliverableType", () => {
  it("detects CAD plans for .dwg and .dxf files", () => {
    expect(detectDeliverableType("Plano_Estructuras_A01.dwg")).toBe("CAD_PLAN");
    expect(detectDeliverableType("detalles_cimentacion.dxf")).toBe("CAD_PLAN");
    expect(detectDeliverableType("PLANO-ARQUITECTURA.DWG")).toBe("CAD_PLAN");
  });

  it("detects municipal license from filename keywords", () => {
    expect(detectDeliverableType("licencia_de_edificacion_2026.pdf")).toBe("MUNICIPAL_LICENSE");
    expect(detectDeliverableType("permiso_municipal_cercado.pdf")).toBe("MUNICIPAL_LICENSE");
    expect(detectDeliverableType("resolucion_subgerencia.docx")).toBe("MUNICIPAL_LICENSE");
  });

  it("detects SUNARP files and reports", () => {
    expect(detectDeliverableType("partida_registral_cayma.pdf")).toBe("SUNARP_FILE");
    expect(detectDeliverableType("memoria_descriptiva_firmada.pdf")).toBe("SUNARP_FILE");
    expect(detectDeliverableType("informe_tecnico_verificador.docx")).toBe("SUNARP_FILE");
    expect(detectDeliverableType("documento_sunarp_tramite.pdf")).toBe("SUNARP_FILE");
  });

  it("detects 3D and VR models", () => {
    expect(detectDeliverableType("fachada_render_final.png")).toBe("VR_MODEL_360");
    expect(detectDeliverableType("recorrido_360_interior.jpg")).toBe("VR_MODEL_360");
    expect(detectDeliverableType("modelo_volumetria.obj")).toBe("VR_MODEL_360");
    expect(detectDeliverableType("edificio_renderizado.fbx")).toBe("VR_MODEL_360");
    expect(detectDeliverableType("casa_unifamiliar.skp")).toBe("VR_MODEL_360");
  });

  it("falls back to OTHER for non-CAD general files", () => {
    expect(detectDeliverableType("presupuesto_general.xlsx")).toBe("OTHER");
    expect(detectDeliverableType("fotos_terreno.zip")).toBe("OTHER");
  });
});
