import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canPerformClinicalCare(user.role)) {
    return NextResponse.json({ error: "Not authorized to dispense a prescription" }, { status: 403 });
  }

  const { id } = await params;
  const prescription = await prisma.prescription.findUnique({ where: { id } });
  if (!prescription) {
    return NextResponse.json({ error: "Prescription not found" }, { status: 404 });
  }
  if (prescription.dispensedAt) {
    return NextResponse.json({ error: "Already dispensed" }, { status: 409 });
  }

  await prisma.prescription.update({
    where: { id },
    data: { dispensingStaffId: user.id, dispensedAt: new Date() },
  });

  await logAction({
    actorId: user.id,
    action: "PRESCRIPTION_DISPENSED",
    targetType: "Prescription",
    targetId: id,
  });

  return NextResponse.redirect(new URL(`/clinical/${prescription.appointmentId}/prescriptions`, request.url), 303);
}
