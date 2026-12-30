import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { fileStorage } from "@/lib/storage/adapter";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const upload = await prisma.priorRecordUpload.findUnique({ where: { id } });
  if (!upload || upload.voidedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const buffer = await fileStorage.read(upload.storageKey);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": upload.mimeType,
      "Content-Disposition": `inline; filename="${upload.fileName.replaceAll('"', "")}"`,
      "Content-Length": String(upload.fileSizeBytes),
    },
  });
}
