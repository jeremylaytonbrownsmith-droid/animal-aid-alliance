import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { canTransition } from "@/lib/scheduling/status-transitions";
import { optionalEnum, optionalPositiveNumber } from "@/lib/forms/optional-number";

const findingSchema = optionalEnum(["NORMAL", "ABNORMAL", "COULD_NOT_EXAM"]);

const examSchema = z.object({
  weightLb: optionalPositiveNumber(),
  temperatureF: optionalPositiveNumber(),
  pulseBpm: optionalPositiveNumber(),
  respiratoryRate: optionalPositiveNumber(),
  tpr: findingSchema,
  subjective: findingSchema,
  objective: findingSchema,
  mucousMembranes: z.string().optional(),
  capillaryRefill: z.string().optional(),
  hydration: z.string().optional(),
  bodyConditionScore: optionalPositiveNumber(),
  heartLungAssessment: z.string().optional(),
  isPregnant: z.literal("on").optional(),
  isInHeat: z.literal("on").optional(),
  isLactating: z.literal("on").optional(),
  isCryptorchid: z.literal("on").optional(),
  abnormalitiesNotes: z.string().optional(),
  asaRiskClass: optionalPositiveNumber(),
  generalAppearance: findingSchema,
  oralCavity: findingSchema,
  eyes: findingSchema,
  ears: findingSchema,
  decision: z.enum(["APPROVED", "DEFERRED", "DECLINED"]),
  decisionReason: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canSignClinicalRecord(user.role)) {
    return NextResponse.json({ error: "Only a veterinarian can sign a pre-op exam" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { preOpExam: true },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (appointment.preOpExam) {
    return NextResponse.json({ error: "This appointment already has a signed pre-op exam" }, { status: 409 });
  }

  const formData = await request.formData();
  const parsed = examSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/exam`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid exam");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const nextStatus = data.decision === "APPROVED" ? "ANESTHESIA" : "MEDICAL_HOLD";
  if (!canTransition(appointment.status as never, nextStatus)) {
    return NextResponse.json(
      { error: `Cannot record an exam while the appointment is ${appointment.status}` },
      { status: 409 },
    );
  }

  await prisma.$transaction([
    prisma.preOpExam.create({
      data: {
        appointmentId: id,
        examVeterinarianId: user.id,
        weightLb: data.weightLb ?? null,
        temperatureF: data.temperatureF ?? null,
        pulseBpm: data.pulseBpm ?? null,
        respiratoryRate: data.respiratoryRate ?? null,
        tpr: data.tpr,
        subjective: data.subjective,
        objective: data.objective,
        mucousMembranes: data.mucousMembranes || null,
        capillaryRefill: data.capillaryRefill || null,
        hydration: data.hydration || null,
        bodyConditionScore: data.bodyConditionScore ?? null,
        heartLungAssessment: data.heartLungAssessment || null,
        isPregnant: data.isPregnant === "on",
        isInHeat: data.isInHeat === "on",
        isLactating: data.isLactating === "on",
        isCryptorchid: data.isCryptorchid === "on",
        abnormalitiesNotes: data.abnormalitiesNotes || null,
        asaRiskClass: data.asaRiskClass ?? null,
        extendedExamJson: {
          generalAppearance: data.generalAppearance,
          oralCavity: data.oralCavity,
          eyes: data.eyes,
          ears: data.ears,
        },
        decision: data.decision,
        decisionReason: data.decisionReason || null,
        veterinarianSignedAt: new Date(),
      },
    }),
    prisma.appointment.update({
      where: { id },
      data: { status: nextStatus, statusChangedAt: new Date() },
    }),
  ]);

  await logAction({
    actorId: user.id,
    action: "PRE_OP_EXAM_SIGNED",
    targetType: "Appointment",
    targetId: id,
    after: { decision: data.decision },
  });

  return NextResponse.redirect(new URL("/board", request.url), 303);
}
