import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";
import { canTransition } from "@/lib/scheduling/status-transitions";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const checkInSchema = z.object({
  identityVerified: z.literal("on").optional(),
  consentCompleted: z.literal("on").optional(),
  priorRecordReviewed: z.literal("on").optional(),
  measuredWeightLb: optionalPositiveNumber(),
  existingMicrochipScanned: z.literal("on").optional(),
  existingMicrochipNumber: z.string().optional(),
  crateAssignment: z.string().optional(),
  belongingsNotes: z.string().optional(),
  paymentStatus: z.string().optional(),
  currentMedicationsNotes: z.string().optional(),

  consentSignedByName: z.string().trim().min(1, "A signature name is required"),
  consentSignatureDataUrl: z
    .string()
    .trim()
    .startsWith("data:image/png;base64,", "A drawn signature is required"),
});

// [UNVERIFIED] — placeholder consent text shown on /checkin, not
// reviewed by counsel. One signature on that intake packet covers all
// four form types below; bump this version whenever the on-screen
// wording changes (ConsentForm rows are immutable — CLAUDE.md hard
// rule 4).
const CHECKIN_INTAKE_CONSENT_VERSION = "checkin-intake-packet-v1-unverified";
const CHECKIN_CONSENT_FORM_TYPES = [
  "SURGICAL_ANESTHESIA_CONSENT",
  "VACCINATION_MICROCHIP_AUTHORIZATION",
  "EMERGENCY_TREATMENT_AUTHORIZATION",
  "FINANCIAL_AGREEMENT",
] as const;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (!canTransition(appointment.status as never, "CHECKED_IN")) {
    return NextResponse.json(
      { error: `Cannot check in an appointment that is ${appointment.status}` },
      { status: 409 },
    );
  }

  const formData = await request.formData();
  const parsed = checkInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL("/checkin", request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid check-in");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;
  const signedAt = new Date();

  await prisma.$transaction([
    prisma.checkInRecord.create({
      data: {
        appointmentId: id,
        staffId: user.id,
        identityVerified: data.identityVerified === "on",
        consentCompleted: data.consentCompleted === "on",
        priorRecordReviewed: data.priorRecordReviewed === "on",
        measuredWeightLb: data.measuredWeightLb ?? null,
        existingMicrochipScanned: data.existingMicrochipScanned === "on",
        existingMicrochipNumber: data.existingMicrochipNumber || null,
        crateAssignment: data.crateAssignment || null,
        belongingsNotes: data.belongingsNotes || null,
        paymentStatus: data.paymentStatus || null,
        currentMedicationsNotes: data.currentMedicationsNotes || null,
      },
    }),
    prisma.appointment.update({
      where: { id },
      data: { status: "CHECKED_IN", statusChangedAt: new Date() },
    }),
    ...CHECKIN_CONSENT_FORM_TYPES.map((formType) =>
      prisma.consentForm.create({
        data: {
          ownerId: appointment.ownerId,
          patientId: appointment.patientId,
          formType,
          formVersion: CHECKIN_INTAKE_CONSENT_VERSION,
          signedAt,
          signedByName: data.consentSignedByName,
          documentUrl: data.consentSignatureDataUrl,
        },
      }),
    ),
  ]);

  await logAction({
    actorId: user.id,
    action: "APPOINTMENT_CHECKED_IN",
    targetType: "Appointment",
    targetId: id,
  });

  return NextResponse.redirect(new URL("/board", request.url), 303);
}
