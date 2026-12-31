import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canManageControlledSubstances } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  type: z.enum(["RECEIVED", "USED", "WASTED", "ADJUSTED", "COUNTED"]),
  // Meaning depends on type: a plain positive count for RECEIVED/USED/
  // WASTED, a signed delta for ADJUSTED, or the new absolute on-hand
  // count for COUNTED — the page's help text spells this out per type.
  quantity: z.coerce.number().int(),
  relatedAppointmentId: z.string().trim().optional(),
  witnessedByStaffId: z.string().trim().optional(),
  reason: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canManageControlledSubstances(user.role)) {
    return errorResponse(request, "Not authorized to record inventory transactions", 403);
  }

  const { id } = await params;
  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return errorResponse(request, "Inventory item not found", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/inventory/${id}`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid transaction");
    return NextResponse.redirect(url, 303);
  }

  const { type, quantity } = parsed.data;
  if ((type === "RECEIVED" || type === "USED" || type === "WASTED") && quantity <= 0) {
    const url = new URL(`/inventory/${id}`, request.url);
    url.searchParams.set("error", "Quantity must be a positive number for this transaction type");
    return NextResponse.redirect(url, 303);
  }
  if (type === "COUNTED" && quantity < 0) {
    const url = new URL(`/inventory/${id}`, request.url);
    url.searchParams.set("error", "Counted quantity cannot be negative");
    return NextResponse.redirect(url, 303);
  }

  // Conventional for controlled-substance waste, not legally confirmed
  // for NC [UNVERIFIED — DECISIONS.md, spec section 19]. Enforced as the
  // conservative default until that's confirmed either way.
  if (item.controlledSubstance && type === "WASTED" && !parsed.data.witnessedByStaffId) {
    const url = new URL(`/inventory/${id}`, request.url);
    url.searchParams.set("error", "A witness is required to log controlled-substance waste");
    return NextResponse.redirect(url, 303);
  }
  if (parsed.data.witnessedByStaffId) {
    const witness = await prisma.appUser.findUnique({ where: { id: parsed.data.witnessedByStaffId } });
    if (!witness || !canManageControlledSubstances(witness.role)) {
      const url = new URL(`/inventory/${id}`, request.url);
      url.searchParams.set("error", "Selected witness is not a valid staff member");
      return NextResponse.redirect(url, 303);
    }
  }

  const delta =
    type === "RECEIVED" ? quantity : type === "USED" || type === "WASTED" ? -quantity : type === "COUNTED" ? quantity - item.quantityOnHand : quantity; // ADJUSTED: signed delta as entered

  const quantityOnHandAfter = item.quantityOnHand + delta;
  if (quantityOnHandAfter < 0) {
    const url = new URL(`/inventory/${id}`, request.url);
    url.searchParams.set("error", `This would leave ${quantityOnHandAfter} on hand, which isn't possible`);
    return NextResponse.redirect(url, 303);
  }

  const [, transaction] = await prisma.$transaction([
    prisma.inventoryItem.update({ where: { id }, data: { quantityOnHand: quantityOnHandAfter } }),
    prisma.inventoryTransaction.create({
      data: {
        inventoryItemId: id,
        type,
        quantity: delta,
        quantityOnHandAfter,
        relatedAppointmentId: parsed.data.relatedAppointmentId || null,
        performedByStaffId: user.id,
        witnessedByStaffId: parsed.data.witnessedByStaffId || null,
        reason: parsed.data.reason || null,
        notes: parsed.data.notes || null,
      },
    }),
  ]);

  await logAction({
    actorId: user.id,
    action: item.controlledSubstance ? "CONTROLLED_SUBSTANCE_TRANSACTION_RECORDED" : "INVENTORY_TRANSACTION_RECORDED",
    targetType: "InventoryTransaction",
    targetId: transaction.id,
    after: { itemId: id, type, quantity: delta, quantityOnHandAfter },
  });

  return NextResponse.redirect(new URL(`/inventory/${id}`, request.url), 303);
}
