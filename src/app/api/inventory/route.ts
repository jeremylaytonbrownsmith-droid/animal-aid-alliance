import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canManageFinance } from "@/lib/auth/permissions";
import { optionalPositiveNumber } from "@/lib/forms/optional-number";
import { parseDollarsToCents } from "@/lib/billing/money";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  unit: z.string().trim().min(1, "Unit is required"),
  quantityOnHand: z.coerce.number().int().min(0).default(0),
  reorderThresholdQty: optionalPositiveNumber(),
  // Entered as a dollar amount in the form (e.g. "12.50") — parsed to
  // integer cents below, never coerced directly (hard rule 2).
  costCentsPerUnit: z.string().trim().optional(),
  controlledSubstance: z.literal("on").optional(),
  medicationId: z.string().trim().optional(),
});

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canManageFinance(user.role)) {
    return errorResponse(request, "Not authorized to manage inventory", 403);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL("/inventory/new", request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid inventory item");
    return NextResponse.redirect(url, 303);
  }

  const location = await prisma.clinicLocation.findFirst();
  if (!location) {
    return errorResponse(request, "No clinic location configured", 409);
  }

  let medication = null;
  if (parsed.data.medicationId) {
    medication = await prisma.medication.findUnique({ where: { id: parsed.data.medicationId } });
    if (!medication) {
      const url = new URL("/inventory/new", request.url);
      url.searchParams.set("error", "Selected medication not found");
      return NextResponse.redirect(url, 303);
    }
  }

  let costCentsPerUnit: number | null = null;
  if (parsed.data.costCentsPerUnit) {
    costCentsPerUnit = parseDollarsToCents(parsed.data.costCentsPerUnit);
    if (costCentsPerUnit === null) {
      const url = new URL("/inventory/new", request.url);
      url.searchParams.set("error", "Enter a valid positive dollar amount for cost per unit");
      return NextResponse.redirect(url, 303);
    }
  }

  const item = await prisma.inventoryItem.create({
    data: {
      clinicLocationId: location.id,
      medicationId: medication?.id ?? null,
      name: parsed.data.name,
      unit: parsed.data.unit,
      quantityOnHand: parsed.data.quantityOnHand,
      reorderThresholdQty: parsed.data.reorderThresholdQty ?? null,
      costCentsPerUnit,
      controlledSubstance: medication?.controlledSubstance ?? Boolean(parsed.data.controlledSubstance),
    },
  });

  await logAction({
    actorId: user.id,
    action: "INVENTORY_ITEM_CREATED",
    targetType: "InventoryItem",
    targetId: item.id,
    after: { name: item.name, quantityOnHand: item.quantityOnHand, controlledSubstance: item.controlledSubstance },
  });

  return NextResponse.redirect(new URL("/inventory", request.url), 303);
}
