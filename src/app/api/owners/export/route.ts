import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";

export async function GET(request: Request) {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  const owners = await prisma.owner.findMany({
    where: {
      voidedAt: null,
      ...(query
        ? {
            OR: [
              { firstName: { contains: query, mode: "insensitive" } },
              { lastName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { primaryPhone: { contains: query, mode: "insensitive" } },
              { patients: { some: { name: { contains: query, mode: "insensitive" }, voidedAt: null } } },
            ],
          }
        : {}),
    },
    include: { patients: { where: { voidedAt: null } } },
    orderBy: { lastName: "asc" },
  });

  const csv = toCsv([
    ["First name", "Last name", "Phone", "Email", "Address", "Patients"],
    ...owners.map((owner) => [
      owner.firstName,
      owner.lastName,
      owner.primaryPhone ?? "",
      owner.email ?? "",
      [owner.street, owner.city, owner.state, owner.zip].filter(Boolean).join(", "),
      owner.patients.map((p) => p.name).join("; "),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="aaa-owners.csv"`,
    },
  });
}
