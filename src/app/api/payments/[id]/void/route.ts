import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canManageFinance } from "@/lib/auth/permissions";
import { logAction } from "@/lib/audit";

// Hard rule 4: nothing is hard deleted. A payment entered in error is
// voided with a reason, never removed — the correction is a new state
// on the same row, not a gap in the ledger.
const bodySchema = z.object({
  reason: z.string().trim().min(1, "A reason is required to void a payment"),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!canManageFinance(user.role)) {
    return NextResponse.json({ error: "Not authorized to void payments" }, { status: 403 });
  }

  const { id } = await params;
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }
  if (payment.voidedAt) {
    return NextResponse.json({ error: "This payment is already voided" }, { status: 409 });
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/billing/${payment.appointmentId}`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid void request");
    return NextResponse.redirect(url, 303);
  }

  await prisma.payment.update({
    where: { id },
    data: { voidedAt: new Date(), voidedReason: parsed.data.reason },
  });

  await logAction({
    actorId: user.id,
    action: "PAYMENT_VOIDED",
    targetType: "Payment",
    targetId: id,
    before: { amountCents: payment.amountCents, method: payment.method },
    after: { reason: parsed.data.reason },
  });

  return NextResponse.redirect(new URL(`/billing/${payment.appointmentId}`, request.url), 303);
}
