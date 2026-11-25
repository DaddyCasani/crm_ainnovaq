import { NextRequest, NextResponse } from "next/server";
import { fetchDriveItems } from "@/lib/google-drive-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const folderId = searchParams.get("folderId");
    const query = searchParams.get("q");

    const result = await fetchDriveItems(folderId, query);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("API /api/drive/files error:", error);
    return NextResponse.json(
      {
        error: error.message || "Error al conectar con Google Drive.",
      },
      { status: 500 }
    );
  }
}
