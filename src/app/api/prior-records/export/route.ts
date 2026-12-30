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

  const uploads = await prisma.priorRecordUpload.findMany({
    orderBy: { uploadedAt: "desc" },
    include: { patient: { include: { owner: true } }, uploadedByStaff: true },
  });

  const csv = toCsv([
    ["Patient", "Owner", "File name", "Description", "Uploaded by", "Uploaded at", "Voided", "Void reason"],
    ...uploads.map((u) => [
      u.patient.name,
      `${u.patient.owner.firstName} ${u.patient.owner.lastName}`,
      u.fileName,
      u.description ?? "",
      u.uploadedByStaff.name,
      new Date(u.uploadedAt).toISOString(),
      u.voidedAt ? "yes" : "no",
      u.voidedReason ?? "",
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-prior-records.csv"` },
  });
}
