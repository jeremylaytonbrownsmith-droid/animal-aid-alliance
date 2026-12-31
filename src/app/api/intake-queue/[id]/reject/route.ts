import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";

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
  const reason = formData.get("reason");

  await prisma.onlineRegistrationSubmission.update({
    where: { id },
    data: {
      status: "REJECTED",
      reviewedByStaffId: user.id,
      reviewedAt: new Date(),
      rejectionReason: typeof reason === "string" && reason.trim() ? reason.trim() : null,
    },
  });

  await logAction({
    actorId: user.id,
    action: "ONLINE_REGISTRATION_REJECTED",
    targetType: "OnlineRegistrationSubmission",
    targetId: id,
    after: { reason: typeof reason === "string" ? reason.trim() : null },
  });

  return NextResponse.redirect(new URL("/intake-queue", request.url), 303);
}
