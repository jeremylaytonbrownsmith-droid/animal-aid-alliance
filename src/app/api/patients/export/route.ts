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

  const patients = await prisma.patient.findMany({
    where: { voidedAt: null },
    include: { owner: true },
    orderBy: { name: "asc" },
  });

  const csv = toCsv([
    ["Patient", "Species", "Breed", "Microchip", "Owner", "Owner phone"],
    ...patients.map((p) => [
      p.name,
      p.species,
      p.primaryBreed ?? "",
      p.microchipNumber ?? "",
      `${p.owner.firstName} ${p.owner.lastName}`,
      p.owner.primaryPhone ?? "",
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-patients.csv"` },
  });
}
