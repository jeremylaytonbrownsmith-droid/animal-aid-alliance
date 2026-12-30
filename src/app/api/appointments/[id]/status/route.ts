import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";
import { canTransition, type AppointmentStatus } from "@/lib/scheduling/status-transitions";

const bodySchema = z.object({
  status: z.enum([
    "SCHEDULED",
    "CHECKED_IN",
    "PRE_OP",
    "ANESTHESIA",
    "SURGERY",
    "VACCINATION_MICROCHIP",
    "RECOVERY",
    "READY_FOR_DISCHARGE",
    "DISCHARGED",
    "MEDICAL_HOLD",
    "CANCELLED",
    "NO_SHOW",
  ]),
  reason: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const targetStatus = parsed.data.status as AppointmentStatus;
  if (!canTransition(appointment.status as AppointmentStatus, targetStatus)) {
    return NextResponse.json(
      { error: `Cannot move from ${appointment.status} to ${targetStatus}` },
      { status: 409 },
    );
  }

  const updated = await prisma.appointment.update({
    where: { id },
    data: {
      status: targetStatus,
      statusChangedAt: new Date(),
      ...(targetStatus === "CANCELLED" ? { cancellationReason: parsed.data.reason } : {}),
      ...(targetStatus === "NO_SHOW" ? { noShowAt: new Date() } : {}),
    },
  });

  await logAction({
    actorId: user.id,
    action: "APPOINTMENT_STATUS_CHANGED",
    targetType: "Appointment",
    targetId: id,
    before: { status: appointment.status },
    after: { status: targetStatus },
  });

  return NextResponse.json({ status: updated.status });
}
