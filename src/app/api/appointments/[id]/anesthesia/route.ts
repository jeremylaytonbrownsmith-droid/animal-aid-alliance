import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  notes: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canSignClinicalRecord(user.role)) {
    return errorResponse(request, "Only a veterinarian can open an anesthesia record", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { anesthesiaRecord: true },
  });
  if (!appointment) {
    return errorResponse(request, "Appointment not found", 404);
  }
  if (appointment.anesthesiaRecord) {
    return errorResponse(request, "An anesthesia record already exists for this appointment", 409);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return NextResponse.redirect(new URL(`/clinical/${id}/anesthesia`, request.url), 303);
  }

  await prisma.anesthesiaRecord.create({
    data: {
      appointmentId: id,
      prescribingVeterinarianId: user.id,
      notes: parsed.data.notes || null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "ANESTHESIA_RECORD_OPENED",
    targetType: "Appointment",
    targetId: id,
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/anesthesia`, request.url), 303);
}
