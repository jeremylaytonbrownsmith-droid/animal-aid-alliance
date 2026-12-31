import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  procedure: z.string().trim().min(1),
  assistantId: z.string().optional(),
  surgeryStartAt: z.string().optional(),
  surgeryEndAt: z.string().optional(),
  techniqueNotes: z.string().optional(),
  findings: z.string().optional(),
  pregnancyOrCryptorchidStatus: z.string().optional(),
  sutureType: z.string().optional(),
  sutureSize: z.string().optional(),
  closureNotes: z.string().optional(),
  tattooLocation: z.string().optional(),
  additionalProcedures: z.string().optional(),
  complications: z.string().optional(),
  estimatedBloodLossMl: optionalPositiveNumber(),
  outcome: z.string().trim().min(1),
  postOpOrders: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canSignClinicalRecord(user.role)) {
    return errorResponse(request, "Only a veterinarian can sign a surgical record", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { surgicalRecord: true },
  });
  if (!appointment) {
    return errorResponse(request, "Appointment not found", 404);
  }
  if (appointment.surgicalRecord) {
    return errorResponse(request, "This appointment already has a signed surgical record", 409);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/surgery`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid surgical record");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  if (data.assistantId) {
    const assistant = await prisma.appUser.findUnique({ where: { id: data.assistantId } });
    if (!assistant) {
      const url = new URL(`/clinical/${id}/surgery`, request.url);
      url.searchParams.set("error", "Selected assistant is not valid");
      return NextResponse.redirect(url, 303);
    }
  }

  await prisma.surgicalRecord.create({
    data: {
      appointmentId: id,
      surgeonId: user.id,
      assistantId: data.assistantId || null,
      procedure: data.procedure,
      surgeryStartAt: data.surgeryStartAt ? new Date(data.surgeryStartAt) : null,
      surgeryEndAt: data.surgeryEndAt ? new Date(data.surgeryEndAt) : null,
      techniqueNotes: data.techniqueNotes || null,
      findings: data.findings || null,
      pregnancyOrCryptorchidStatus: data.pregnancyOrCryptorchidStatus || null,
      sutureType: data.sutureType || null,
      sutureSize: data.sutureSize || null,
      closureNotes: data.closureNotes || null,
      tattooLocation: data.tattooLocation || null,
      additionalProcedures: data.additionalProcedures || null,
      complications: data.complications || null,
      estimatedBloodLossMl: data.estimatedBloodLossMl ?? null,
      outcome: data.outcome,
      postOpOrders: data.postOpOrders || null,
      surgeonSignedAt: new Date(),
    },
  });

  await logAction({
    actorId: user.id,
    action: "SURGICAL_RECORD_SIGNED",
    targetType: "Appointment",
    targetId: id,
    after: { procedure: data.procedure, outcome: data.outcome },
  });

  return NextResponse.redirect(new URL("/board", request.url), 303);
}
