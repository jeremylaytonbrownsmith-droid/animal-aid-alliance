import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const registrationSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  primaryPhone: z.string().trim().min(1).optional().or(z.literal("")),
  email: z.email().optional().or(z.literal("")),
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  communicationConsent: z.literal("on").optional(),

  patientName: z.string().trim().min(1),
  species: z.enum(["CANINE", "FELINE", "OTHER"]),
  primaryBreed: z.string().optional(),
  color: z.string().optional(),
  sex: z.string().optional(),
  weightLb: optionalPositiveNumber(),
  microchipNumber: z.string().optional(),
  knownMedicalHistory: z.string().optional(),

  requestFinancialAssistance: z.literal("on").optional(),
  financialAssistanceNotes: z.string().optional(),

  signedByName: z.string().trim().min(1, "A signature name is required"),
  signatureDataUrl: z
    .string()
    .trim()
    .startsWith("data:image/png;base64,", "A drawn signature is required"),
});

// [UNVERIFIED] — placeholder acknowledgment text shown on /register, not
// reviewed by counsel. Bump these version strings whenever the matching
// wording changes, so existing signed ConsentForm rows keep referring to
// the exact text the owner actually saw and signed (consent forms are
// immutable — see CLAUDE.md hard rule 4).
const OWNER_REGISTRATION_CONSENT_VERSION = "owner-registration-v1-unverified";
const MEDICAL_HISTORY_CONSENT_VERSION = "medical-history-v1-unverified";
const FINANCIAL_ASSISTANCE_ELIGIBILITY_CONSENT_VERSION =
  "financial-assistance-eligibility-v1-unverified";

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }

  const formData = await request.formData();
  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL("/register", request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid submission");
    return NextResponse.redirect(url, 303);
  }

  const data = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const owner = await tx.owner.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        primaryPhone: data.primaryPhone || null,
        email: data.email || null,
        street: data.street || null,
        city: data.city || null,
        state: data.state || null,
        zip: data.zip || null,
        communicationConsent: data.communicationConsent === "on",
        financialAssistanceProgram:
          data.requestFinancialAssistance === "on" ? "Requested — pending staff review" : null,
        notes: data.financialAssistanceNotes
          ? `Financial assistance request notes: ${data.financialAssistanceNotes}`
          : null,
      },
    });

    const patient = await tx.patient.create({
      data: {
        ownerId: owner.id,
        name: data.patientName,
        species: data.species,
        primaryBreed: data.primaryBreed || null,
        color: data.color || null,
        sex: data.sex || null,
        weightLb: data.weightLb ?? null,
        microchipNumber: data.microchipNumber || null,
        medicalAlerts: data.knownMedicalHistory || null,
      },
    });

    const signedAt = new Date();

    await tx.consentForm.create({
      data: {
        ownerId: owner.id,
        patientId: patient.id,
        formType: "OWNER_REGISTRATION",
        formVersion: OWNER_REGISTRATION_CONSENT_VERSION,
        signedAt,
        signedByName: data.signedByName,
        documentUrl: data.signatureDataUrl,
      },
    });

    await tx.consentForm.create({
      data: {
        ownerId: owner.id,
        patientId: patient.id,
        formType: "MEDICAL_HISTORY",
        formVersion: MEDICAL_HISTORY_CONSENT_VERSION,
        signedAt,
        signedByName: data.signedByName,
        documentUrl: data.signatureDataUrl,
      },
    });

    if (data.requestFinancialAssistance === "on") {
      await tx.consentForm.create({
        data: {
          ownerId: owner.id,
          patientId: patient.id,
          formType: "FINANCIAL_ASSISTANCE_ELIGIBILITY",
          formVersion: FINANCIAL_ASSISTANCE_ELIGIBILITY_CONSENT_VERSION,
          signedAt,
          signedByName: data.signedByName,
          documentUrl: data.signatureDataUrl,
        },
      });
    }

    return { owner, patient };
  });

  await logAction({
    actorId: user.id,
    action: "REGISTRATION_CREATED",
    targetType: "Patient",
    targetId: result.patient.id,
    after: { ownerId: result.owner.id, patientName: result.patient.name },
  });

  return NextResponse.redirect(
    new URL(`/schedule?patientId=${result.patient.id}`, request.url),
    303,
  );
}
