import { NextRequest, NextResponse } from "next/server";
import { ensureCustomerFolder } from "@/lib/google-drive-server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { district, legalName, customerId } = body;

    if (!legalName || typeof legalName !== "string" || !legalName.trim()) {
      return NextResponse.json(
        { error: "legalName es requerido para crear o buscar la carpeta de Drive." },
        { status: 400 }
      );
    }

    const folderInfo = await ensureCustomerFolder(district, legalName);
    return NextResponse.json(folderInfo);
  } catch (error: any) {
    console.error("API /api/drive/customer-folder error:", error);
    return NextResponse.json(
      {
        error: error.message || "Error al sincronizar la carpeta del cliente en Google Drive.",
      },
      { status: 500 }
    );
  }
}
