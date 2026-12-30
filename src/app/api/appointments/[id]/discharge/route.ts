import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canStaffDischarge } from "@/lib/auth/permissions";
import { canTransition } from "@/lib/scheduling/status-transitions";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  acknowledgedByName: z.string().trim().min(1, "Owner name is required to acknowledge discharge"),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canStaffDischarge(user.role)) {
    return NextResponse.json({ error: "Not authorized to discharge a patient" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { dischargeRecord: true },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (appointment.dischargeRecord) {
    return NextResponse.json({ error: "This appointment has already been discharged" }, { status: 409 });
  }
  if (!canTransition(appointment.status as never, "DISCHARGED")) {
    return NextResponse.json(
      { error: `Cannot discharge while the appointment is ${appointment.status}` },
      { status: 409 },
    );
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/discharge`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid discharge");
    return NextResponse.redirect(url, 303);
  }

  await prisma.$transaction([
    prisma.dischargeRecord.create({
      data: {
        appointmentId: id,
        acknowledgedAt: new Date(),
        acknowledgedByName: parsed.data.acknowledgedByName,
      },
    }),
    prisma.appointment.update({
      where: { id },
      data: { status: "DISCHARGED", statusChangedAt: new Date() },
    }),
  ]);

  await logAction({
    actorId: user.id,
    action: "PATIENT_DISCHARGED",
    targetType: "Appointment",
    targetId: id,
  });

  return NextResponse.redirect(new URL("/board", request.url), 303);
}
