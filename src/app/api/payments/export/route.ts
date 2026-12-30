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

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: { collectedByStaff: true, appointment: { include: { patient: true, owner: true } } },
  });

  const csv = toCsv([
    ["Patient", "Owner", "Amount", "Method", "Collected by", "Date", "Voided", "Void reason"],
    ...payments.map((payment) => [
      payment.appointment.patient.name,
      `${payment.appointment.owner.firstName} ${payment.appointment.owner.lastName}`,
      (payment.amountCents / 100).toFixed(2),
      payment.method,
      payment.collectedByStaff.name,
      payment.createdAt.toISOString(),
      payment.voidedAt ? "yes" : "no",
      payment.voidedReason ?? "",
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-payments.csv"` },
  });
}
