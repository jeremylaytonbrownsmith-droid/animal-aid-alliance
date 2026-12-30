import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: { transactions: { orderBy: { createdAt: "desc" }, include: { performedByStaff: true, witnessedByStaff: true } } },
  });
  if (!item) {
    return NextResponse.json({ error: "Inventory item not found" }, { status: 404 });
  }

  const csv = toCsv([
    ["Type", "Quantity", "Balance after", "Performed by", "Witness", "Reason", "Date"],
    ...item.transactions.map((tx) => [
      tx.type,
      String(tx.quantity),
      String(tx.quantityOnHandAfter),
      tx.performedByStaff.name,
      tx.witnessedByStaff?.name ?? "",
      tx.reason ?? "",
      tx.createdAt.toISOString(),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-inventory-${item.name.replace(/[^a-z0-9]+/gi, "-")}.csv"` },
  });
}
