import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";

export async function GET() {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const submissions = await prisma.onlineRegistrationSubmission.findMany({
    orderBy: { createdAt: "desc" },
    include: { reviewedByStaff: true },
  });

  const csv = toCsv([
    [
      "Source",
      "External submission ID",
      "Status",
      "Parsed owner name",
      "Parsed email",
      "Parsed phone",
      "Parsed patient name",
      "Parsed species",
      "Parsed microchip",
      "Unmapped fields",
      "Reviewed by",
      "Reviewed at",
      "Rejection reason",
      "Submitted at",
    ],
    ...submissions.map((s) => [
      s.source,
      s.externalSubmissionId,
      s.status,
      [s.parsedOwnerFirstName, s.parsedOwnerLastName].filter(Boolean).join(" "),
      s.parsedEmail ?? "",
      s.parsedPhone ?? "",
      s.parsedPatientName ?? "",
      s.parsedSpecies ?? "",
      s.parsedMicrochipNumber ?? "",
      Array.isArray(s.unmappedFieldKeys) ? s.unmappedFieldKeys.join("; ") : "",
      s.reviewedByStaff?.name ?? "",
      s.reviewedAt?.toISOString() ?? "",
      s.rejectionReason ?? "",
      s.createdAt.toISOString(),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-intake-queue.csv"` },
  });
}
