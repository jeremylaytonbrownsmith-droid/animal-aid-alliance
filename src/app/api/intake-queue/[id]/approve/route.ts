import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";

// Same bar as /api/registrations (any signed-in staff member, no extra
// role gate) — this creates the same kind of Owner/Patient record that
// route does, just pre-filled from a reviewed online submission instead
// of typed fresh. It deliberately does NOT create a signed consent
// form — the owner still signs that in person at check-in, same as
// today. See DECISIONS.md "Jotform" for why.
const approveSchema = z.object({
  ownerFirstName: z.string().trim().min(1),
  ownerLastName: z.string().trim().min(1),
  email: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  patientName: z.string().trim().min(1),
  species: z.enum(["CANINE", "FELINE", "OTHER"]),
  microchipNumber: z.string().trim().optional().or(z.literal("")),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }

  const { id } = await params;
  const submission = await prisma.onlineRegistrationSubmission.findUnique({ where: { id } });
  if (!submission) {
    return errorResponse(request, "Submission not found", 404);
  }
  if (submission.status !== "PENDING_REVIEW") {
    const url = new URL("/intake-queue", request.url);
    url.searchParams.set("error", "That submission has already been reviewed");
    return NextResponse.redirect(url, 303);
  }

  const formData = await request.formData();
  const parsed = approveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL("/intake-queue", request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid submission");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const owner = await tx.owner.create({
      data: {
        firstName: data.ownerFirstName,
        lastName: data.ownerLastName,
        email: data.email || null,
        primaryPhone: data.phone || null,
      },
    });
    const patient = await tx.patient.create({
      data: {
        ownerId: owner.id,
        name: data.patientName,
        species: data.species,
        microchipNumber: data.microchipNumber || null,
      },
    });
    const updated = await tx.onlineRegistrationSubmission.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewedByStaffId: user.id,
        reviewedAt: new Date(),
        createdOwnerId: owner.id,
        createdPatientId: patient.id,
      },
    });
    return { owner, patient, updated };
  });

  await logAction({
    actorId: user.id,
    action: "ONLINE_REGISTRATION_APPROVED",
    targetType: "OnlineRegistrationSubmission",
    targetId: id,
    after: { ownerId: result.owner.id, patientId: result.patient.id },
  });

  return NextResponse.redirect(new URL("/intake-queue", request.url), 303);
}
