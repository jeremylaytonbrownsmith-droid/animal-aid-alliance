import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  chipNumber: z.string().trim().min(1),
  manufacturer: z.string().optional(),
  implantationSite: z.string().optional(),
  registryName: z.string().optional(),
  postImplantScanVerified: z.literal("on").optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canPerformClinicalCare(user.role)) {
    return NextResponse.json({ error: "Not authorized to record a microchip implant" }, { status: 403 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { microchipRecord: true },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (appointment.microchipRecord) {
    return NextResponse.json({ error: "A microchip record already exists for this appointment" }, { status: 409 });
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/clinical/${id}/vaccination`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid microchip record");
    return NextResponse.redirect(url, 303);
  }
  const data = parsed.data;

  const record = await prisma.microchipRecord.create({
    data: {
      patientId: appointment.patientId,
      appointmentId: id,
      chipNumber: data.chipNumber,
      manufacturer: data.manufacturer || null,
      implantedAt: new Date(),
      implantationSite: data.implantationSite || null,
      staffId: user.id,
      postImplantScanVerified: data.postImplantScanVerified === "on",
      registryName: data.registryName || null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "MICROCHIP_IMPLANTED",
    targetType: "MicrochipRecord",
    targetId: record.id,
  });

  return NextResponse.redirect(new URL(`/clinical/${id}/vaccination`, request.url), 303);
}
