import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  voidedReason: z.string().trim().min(1, "A reason is required to remove a file"),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }

  const { id } = await params;
  const upload = await prisma.priorRecordUpload.findUnique({ where: { id } });
  if (!upload) {
    return errorResponse(request, "Not found", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/patients/${upload.patientId}`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid request");
    return NextResponse.redirect(url, 303);
  }

  // Soft delete only — the file itself stays on disk via the storage
  // adapter. See CLAUDE.md hard rule 4: nothing is hard deleted.
  await prisma.priorRecordUpload.update({
    where: { id },
    data: { voidedAt: new Date(), voidedReason: parsed.data.voidedReason },
  });

  await logAction({
    actorId: user.id,
    action: "PRIOR_RECORD_VOIDED",
    targetType: "PriorRecordUpload",
    targetId: id,
    before: { voidedAt: null },
    after: { voidedAt: new Date(), voidedReason: parsed.data.voidedReason },
  });

  return NextResponse.redirect(new URL(`/patients/${upload.patientId}`, request.url), 303);
}
