import { NextResponse } from "next/server";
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
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canPerformClinicalCare(user.role)) {
    return NextResponse.json({ error: "Not authorized to clear a patient for discharge" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { recoveryRecord: true },
  });
  if (!appointment?.recoveryRecord) {
    return NextResponse.json({ error: "Recovery hasn't been opened for this appointment yet" }, { status: 404 });
  }
  if (!canTransition(appointment.status as never, "READY_FOR_DISCHARGE")) {
    return NextResponse.json(
      { error: `Cannot clear for discharge while the appointment is ${appointment.status}` },
      { status: 409 },
    );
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
