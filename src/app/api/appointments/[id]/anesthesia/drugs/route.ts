import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { calculateDose } from "@/lib/anesthesia/dosing";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  medicationName: z.string().trim().min(1),
  concentration: z.string().trim().min(1),
  weightKg: z.coerce.number().positive(),
  dosePerKgMg: z.coerce.number().positive(),
  concentrationMgPerMl: z.coerce.number().positive(),
  route: z.string().trim().min(1),
  lotNumber: z.string().optional(),
  verifiedByStaffId: z.string().trim().min(1, "A verifying staff member is required"),
  notes: z.string().optional(),
  actualDose: optionalPositiveNumber(),
  actualVolume: optionalPositiveNumber(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canPerformClinicalCare(user.role)) {
    return errorResponse(request, "Not authorized to record anesthesia drugs", 403);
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
    const url = new URL(`/clinical/${id}/anesthesia`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid drug entry");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const { doseMg, volumeMl } = calculateDose({
    weightKg: data.weightKg,
    dosePerKgMg: data.dosePerKgMg,
    concentrationMgPerMl: data.concentrationMgPerMl,
  });

  const verifier = await prisma.appUser.findUnique({ where: { id: data.verifiedByStaffId } });
  if (!verifier || !canPerformClinicalCare(verifier.role)) {
    const url = new URL(`/clinical/${id}/anesthesia`, request.url);
    url.searchParams.set("error", "Verifying staff member is not valid");
    return NextResponse.redirect(url, 303);
  }

  const entry = await prisma.anesthesiaDrugEntry.create({
    data: {
      anesthesiaRecordId: appointment.anesthesiaRecord.id,
      medicationName: data.medicationName,
      concentration: data.concentration,
      prescribedDose: data.dosePerKgMg,
      calculatedDose: doseMg,
      calculatedVolume: volumeMl,
      actualDose: data.actualDose ?? null,
      actualVolume: data.actualVolume ?? null,
      route: data.route,
      lotNumber: data.lotNumber || null,
      notes: data.notes || null,
      verifiedByStaffId: data.verifiedByStaffId,
      administeringStaffId: data.actualDose ? user.id : null,
      administeredAt: data.actualDose ? new Date() : null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "ANESTHESIA_DRUG_RECORDED",
    targetType: "AnesthesiaDrugEntry",
    targetId: entry.id,
    after: { medicationName: data.medicationName, calculatedDose: doseMg, calculatedVolume: volumeMl },
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/anesthesia`, request.url), 303);
}
