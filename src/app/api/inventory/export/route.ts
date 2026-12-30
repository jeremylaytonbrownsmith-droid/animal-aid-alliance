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

  const items = await prisma.inventoryItem.findMany({ where: { voidedAt: null }, orderBy: { name: "asc" } });

  const csv = toCsv([
    ["Name", "Unit", "Quantity on hand", "Reorder threshold", "Cost per unit", "Controlled substance"],
    ...items.map((item) => [
      item.name,
      item.unit,
      String(item.quantityOnHand),
      item.reorderThresholdQty !== null ? String(item.reorderThresholdQty) : "",
      item.costCentsPerUnit !== null ? (item.costCentsPerUnit / 100).toFixed(2) : "",
      item.controlledSubstance ? "yes" : "no",
    ]),
  ]);

  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="aaa-inventory.csv"` },
  });
}
