import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare, canSignClinicalRecord } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";

const bodySchema = z.object({
  vaccineType: z.enum(["RABIES", "FVRCP", "DAPP_DHPP", "FELV", "BORDETELLA", "OTHER"]),
  product: z.string().trim().min(1),
  manufacturer: z.string().trim().min(1),
  lotSerial: z.string().trim().min(1),
  expirationDate: z.string().trim().min(1),
  dose: z.string().trim().min(1),
  route: z.string().trim().min(1),
  site: z.string().trim().min(1),
  doseType: z.enum(["INITIAL", "BOOSTER"]),
  durationMonths: optionalPositiveNumber(),
  tagNumber: z.string().trim().optional(),
  supervisingVeterinarianId: z.string().trim().min(1, "A supervising veterinarian is required"),
  adverseReactionNotes: z.string().optional(),
});

// [UNVERIFIED] — the exact numbering format isn't mandated by any NC rule
// found (tracked in DECISIONS.md). Anything unique and readable works.
function generateCertificateNumber(now: Date): string {
  const year = now.getFullYear();
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `RAB-${year}-${suffix}`;
}

// NCGS 130A-189 and 10A NCAC 41G .0101: a rabies certificate is legally
// valid for exactly one year from administration in NC, regardless of
// the vaccine manufacturer's labeled duration. Do not confuse this with
// VaccinationRecord.nextDueDate, which reflects the vaccine's medical
// booster schedule.
function legalRabiesExpiry(administrationDate: Date): Date {
  return new Date(administrationDate.getFullYear() + 1, administrationDate.getMonth(), administrationDate.getDate());
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canPerformClinicalCare(user.role)) {
    return NextResponse.json({ error: "Not authorized to record a vaccination" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/vaccination`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid vaccination record");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const supervisor = await prisma.appUser.findUnique({ where: { id: data.supervisingVeterinarianId } });
  if (!supervisor || !canSignClinicalRecord(supervisor.role)) {
    const url = new URL(`/clinical/${id}/vaccination`, request.url);
    url.searchParams.set("error", "Supervising veterinarian is not valid");
    return NextResponse.redirect(url, 303);
  }

  const now = new Date();
  const record = await prisma.vaccinationRecord.create({
    data: {
      patientId: appointment.patientId,
      appointmentId: id,
      vaccineType: data.vaccineType,
      product: data.product,
      manufacturer: data.manufacturer,
      lotSerial: data.lotSerial,
      expirationDate: new Date(data.expirationDate),
      administrationDate: now,
      dose: data.dose,
      route: data.route,
      site: data.site,
      doseType: data.doseType,
      durationMonths: data.durationMonths ?? null,
      nextDueDate: data.durationMonths
        ? new Date(now.getFullYear(), now.getMonth() + data.durationMonths, now.getDate())
        : null,
      administeringStaffId: user.id,
      supervisingVeterinarianId: data.supervisingVeterinarianId,
      adverseReactionNotes: data.adverseReactionNotes || null,
    },
  });

  let certificateNumber: string | null = null;
  if (data.vaccineType === "RABIES") {
    certificateNumber = generateCertificateNumber(now);
    await prisma.rabiesCertificate.create({
      data: {
        vaccinationRecordId: record.id,
        certificateNumber,
        tagNumber: data.tagNumber || null,
        legalExpiresAt: legalRabiesExpiry(now),
      },
    });
  }

  await logAction({
    actorId: user.id,
    action: "VACCINATION_RECORDED",
    targetType: "VaccinationRecord",
    targetId: record.id,
    after: { vaccineType: data.vaccineType, certificateNumber },
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/vaccination`, request.url), 303);
}
