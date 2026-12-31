import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  medicationId: z.string().trim().min(1),
  strength: z.string().optional(),
  dose: z.string().trim().min(1),
  route: z.string().trim().min(1),
  frequency: z.string().trim().min(1),
  duration: z.string().trim().min(1),
  quantity: z.string().trim().min(1),
  refills: z.coerce.number().int().min(0).default(0),
  ownerInstructions: z.string().optional(),
  precautions: z.string().optional(),
  isTakeHome: z.literal("on").optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canSignClinicalRecord(user.role)) {
    return errorResponse(request, "Only a veterinarian can write a prescription", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) {
    return errorResponse(request, "Appointment not found", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/prescriptions`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid prescription");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const medication = await prisma.medication.findUnique({ where: { id: data.medicationId } });
  if (!medication) {
    const url = new URL(`/clinical/${id}/prescriptions`, request.url);
    url.searchParams.set("error", "Selected medication is not valid");
    return NextResponse.redirect(url, 303);
  }

  const prescription = await prisma.prescription.create({
    data: {
      appointmentId: id,
      patientId: appointment.patientId,
      medicationId: data.medicationId,
      strength: data.strength || null,
      dose: data.dose,
      route: data.route,
      frequency: data.frequency,
      duration: data.duration,
      quantity: data.quantity,
      startAt: new Date(),
      refills: data.refills,
      ownerInstructions: data.ownerInstructions || null,
      precautions: data.precautions || null,
      prescribingVeterinarianId: user.id,
      isTakeHome: data.isTakeHome === "on",
    },
  });

  await logAction({
    actorId: user.id,
    action: "PRESCRIPTION_WRITTEN",
    targetType: "Prescription",
    targetId: prescription.id,
    after: { medication: medication.genericName, controlledSubstance: medication.controlledSubstance },
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/prescriptions`, request.url), 303);
}
