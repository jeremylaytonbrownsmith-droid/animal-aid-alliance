import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canStaffRecovery } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  painScore: optionalPositiveNumber(),
  incisionNotes: z.string().optional(),
  bleedingNotes: z.string().optional(),
  additionalMedicationsNotes: z.string().optional(),
  complicationsNotes: z.string().optional(),
  alertnessMobilityNotes: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canStaffRecovery(user.role)) {
    return errorResponse(request, "Not authorized to staff recovery", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { recoveryRecord: true },
  });
  if (!appointment) {
    return errorResponse(request, "Appointment not found", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return NextResponse.redirect(new URL(`/clinical/${id}/recovery`, request.url), 303);
  }
  const data = parsed.data;

  if (appointment.recoveryRecord) {
    await prisma.recoveryRecord.update({
      where: { appointmentId: id },
      data: {
        painScore: data.painScore ?? appointment.recoveryRecord.painScore,
        incisionNotes: data.incisionNotes || appointment.recoveryRecord.incisionNotes,
        bleedingNotes: data.bleedingNotes || appointment.recoveryRecord.bleedingNotes,
        additionalMedicationsNotes: data.additionalMedicationsNotes || appointment.recoveryRecord.additionalMedicationsNotes,
        complicationsNotes: data.complicationsNotes || appointment.recoveryRecord.complicationsNotes,
        alertnessMobilityNotes: data.alertnessMobilityNotes || appointment.recoveryRecord.alertnessMobilityNotes,
      },
    });
  } else {
    await prisma.recoveryRecord.create({
      data: {
        appointmentId: id,
        recoveryArrivalAt: new Date(),
        staffId: user.id,
        painScore: data.painScore ?? null,
        incisionNotes: data.incisionNotes || null,
        bleedingNotes: data.bleedingNotes || null,
        additionalMedicationsNotes: data.additionalMedicationsNotes || null,
        complicationsNotes: data.complicationsNotes || null,
        alertnessMobilityNotes: data.alertnessMobilityNotes || null,
      },
    });

    await logAction({
      actorId: user.id,
      action: "RECOVERY_STARTED",
      targetType: "Appointment",
      targetId: id,
    });
  }

  return NextResponse.redirect(new URL(`/clinical/${id}/recovery`, request.url), 303);
}
