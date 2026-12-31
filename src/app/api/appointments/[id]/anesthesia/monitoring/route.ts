import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  heartRate: optionalPositiveNumber(),
  respiratoryRate: optionalPositiveNumber(),
  spo2: optionalPositiveNumber(),
  temperatureF: optionalPositiveNumber(),
  bloodPressure: z.string().optional(),
  depth: z.string().optional(),
  oxygenFlow: optionalPositiveNumber(),
  inhalantConcentration: optionalPositiveNumber(),
  complicationsNotes: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canPerformClinicalCare(user.role)) {
    return errorResponse(request, "Not authorized to record monitoring vitals", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { anesthesiaRecord: true },
  });
  if (!appointment?.anesthesiaRecord) {
    return errorResponse(request, "No anesthesia record is open for this appointment", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return NextResponse.redirect(new URL(`/clinical/${id}/anesthesia`, request.url), 303);
  }
  const data = parsed.data;

  const entry = await prisma.anesthesiaMonitoringEntry.create({
    data: {
      anesthesiaRecordId: appointment.anesthesiaRecord.id,
      heartRate: data.heartRate ?? null,
      respiratoryRate: data.respiratoryRate ?? null,
      spo2: data.spo2 ?? null,
      temperatureF: data.temperatureF ?? null,
      bloodPressure: data.bloodPressure || null,
      depth: data.depth || null,
      oxygenFlow: data.oxygenFlow ?? null,
      inhalantConcentration: data.inhalantConcentration ?? null,
      complicationsNotes: data.complicationsNotes || null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "ANESTHESIA_MONITORING_RECORDED",
    targetType: "AnesthesiaMonitoringEntry",
    targetId: entry.id,
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/anesthesia`, request.url), 303);
}
