import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canPerformClinicalCare } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canPerformClinicalCare(user.role)) {
    return errorResponse(request, "Not authorized to dispense a prescription", 403);
  }

  const { id } = await params;
  const prescription = await prisma.prescription.findUnique({ where: { id } });
  if (!prescription) {
    return errorResponse(request, "Prescription not found", 404);
  }
  if (prescription.dispensedAt) {
    return errorResponse(request, "Already dispensed", 409);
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
