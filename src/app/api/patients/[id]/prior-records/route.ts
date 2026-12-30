import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";
import { fileStorage } from "@/lib/storage/adapter";

// Spec section 4: "Upload prior records as PDFs, images or documents."
// Kept to document formats so the file is always viewable/printable
// from the admin UI without a third-party viewer.
const ALLOWED_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id: patientId } = await params;
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient || patient.voidedAt) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  const redirectWithError = (message: string) => {
    const url = new URL(`/patients/${patientId}`, request.url);
    url.searchParams.set("error", message);
    return NextResponse.redirect(url, 303);
  };

  const formData = await request.formData();
  const file = formData.get("file");
  const description = formData.get("description");
  if (!(file instanceof File) || file.size === 0) {
    return redirectWithError("Choose a file to upload");
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return redirectWithError("Only PDF, JPEG, PNG, or WebP files are accepted");
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return redirectWithError("File is larger than the 15 MB limit");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { storageKey } = await fileStorage.save(buffer);

  const upload = await prisma.priorRecordUpload.create({
    data: {
      patientId,
      uploadedByStaffId: user.id,
      storageKey,
      fileName: file.name || "upload",
      mimeType: file.type,
      fileSizeBytes: file.size,
      description: typeof description === "string" && description.trim() ? description.trim() : null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "PRIOR_RECORD_UPLOADED",
    targetType: "PriorRecordUpload",
    targetId: upload.id,
    after: { patientId, fileName: upload.fileName },
  });

  return NextResponse.redirect(new URL(`/patients/${patientId}`, request.url), 303);
}
