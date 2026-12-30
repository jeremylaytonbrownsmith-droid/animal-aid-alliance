import { NextResponse } from "next/server";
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
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canSignClinicalRecord(user.role)) {
    return NextResponse.json({ error: "Only a veterinarian can open an anesthesia record" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { anesthesiaRecord: true },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (appointment.anesthesiaRecord) {
    return NextResponse.json({ error: "An anesthesia record already exists for this appointment" }, { status: 409 });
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
