import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { detectDeliverableType } from "@/features/deliverables/deliverable-type-detector";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const customerId = formData.get("customerId")?.toString() || "general";
    const files = formData.getAll("files") as File[];
    const singleFile = formData.get("file") as File | null;

    const allFiles = [...files, ...(singleFile ? [singleFile] : [])].filter(
      (f): f is File => f instanceof File && f.size > 0
    );

    if (allFiles.length === 0) {
      return NextResponse.json(
        { error: "No se enviaron archivos válidos para subir." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "expedientes",
      customerId
    );

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const uploaded = [];

    for (const file of allFiles) {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const uniqueFileName = `${Date.now()}_${sanitizedName}`;
      const filePath = path.join(uploadDir, uniqueFileName);

      const arrayBuffer = await file.arrayBuffer();
      fs.writeFileSync(filePath, Buffer.from(arrayBuffer));

      const relativeUrl = `/uploads/expedientes/${customerId}/${uniqueFileName}`;
      const detectedType = detectDeliverableType(file.name);

      uploaded.push({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        fileUrl: relativeUrl,
        size: file.size,
        type: detectedType,
      });
    }

    return NextResponse.json({ uploaded }, { status: 201 });
  } catch (err: any) {
    console.error("Error en upload-deliverable:", err);
    return NextResponse.json(
      { error: err.message || "Error al procesar la subida de archivos." },
      { status: 500 }
    );
  }
}
