import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canStaffRecovery } from "@/lib/auth/permissions";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  temperatureF: optionalPositiveNumber(),
  heartRate: optionalPositiveNumber(),
  respiratoryRate: optionalPositiveNumber(),
  mucousMembranes: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canStaffRecovery(user.role)) {
    return NextResponse.json({ error: "Not authorized to record recovery vitals" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { recoveryRecord: true },
  });
  if (!appointment?.recoveryRecord) {
    return NextResponse.json({ error: "Recovery hasn't been opened for this appointment yet" }, { status: 404 });
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return NextResponse.redirect(new URL(`/clinical/${id}/recovery`, request.url), 303);
  }
  const data = parsed.data;

  await prisma.recoveryVitalEntry.create({
    data: {
      recoveryRecordId: appointment.recoveryRecord.id,
      temperatureF: data.temperatureF ?? null,
      heartRate: data.heartRate ?? null,
      respiratoryRate: data.respiratoryRate ?? null,
      mucousMembranes: data.mucousMembranes || null,
    },
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/recovery`, request.url), 303);
}
