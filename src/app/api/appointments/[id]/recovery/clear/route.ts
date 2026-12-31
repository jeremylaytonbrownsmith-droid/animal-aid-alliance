import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { canTransition } from "@/lib/scheduling/status-transitions";
import { logAction } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canPerformClinicalCare(user.role)) {
    return errorResponse(request, "Not authorized to clear a patient for discharge", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { recoveryRecord: true },
  });
  if (!appointment?.recoveryRecord) {
    return errorResponse(request, "Recovery hasn't been opened for this appointment yet", 404);
  }
  if (!canTransition(appointment.status as never, "READY_FOR_DISCHARGE")) {
    return errorResponse(request, `Cannot clear for discharge while the appointment is ${appointment.status}`, 409);
  }

  await prisma.$transaction([
    prisma.recoveryRecord.update({
      where: { appointmentId: id },
      data: { clearedForDischargeAt: new Date(), clearedByStaffId: user.id },
    }),
    prisma.appointment.update({
      where: { id },
      data: { status: "READY_FOR_DISCHARGE", statusChangedAt: new Date() },
    }),
  ]);

  await logAction({
    actorId: user.id,
    action: "CLEARED_FOR_DISCHARGE",
    targetType: "Appointment",
    targetId: id,
  });

  return NextResponse.redirect(new URL("/board", request.url), 303);
}
