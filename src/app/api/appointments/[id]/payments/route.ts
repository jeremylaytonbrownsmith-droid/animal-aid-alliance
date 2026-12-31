import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { canManageFinance } from "@/lib/auth/permissions";
import { parseDollarsToCents } from "@/lib/billing/money";
import { FakePaymentProcessor } from "@/lib/payments/adapter";
import { logAction } from "@/lib/audit";

const bodySchema = z.object({
  amount: z.string().trim().min(1, "Amount is required"),
  method: z.enum(["CASH", "CARD", "CHECK", "WAIVED", "OTHER"]),
});

// No real processor is chosen yet — card "charges" go through the fake
// adapter so the recorded flow matches what a real processor swap will
// look like, without pretending to actually move money.
const paymentProcessor = new FakePaymentProcessor();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }
  if (!canManageFinance(user.role)) {
    return errorResponse(request, "Not authorized to record payments", 403);
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) {
    return errorResponse(request, "Appointment not found", 404);
  }

  const formData = await request.formData();
  const parsed = bodySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const url = new URL(`/billing/${id}`, request.url);
    url.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid payment");
    return NextResponse.redirect(url, 303);
  }

  const amountCents = parseDollarsToCents(parsed.data.amount);
  if (amountCents === null || amountCents <= 0) {
    const url = new URL(`/billing/${id}`, request.url);
    url.searchParams.set("error", "Enter a valid positive dollar amount");
    return NextResponse.redirect(url, 303);
  }

  let processorReference: string | null = null;
  if (parsed.data.method === "CARD") {
    const result = await paymentProcessor.charge({ appointmentId: id, amountCents });
    processorReference = result.processorReference;
  }

  const payment = await prisma.payment.create({
    data: {
      appointmentId: id,
      amountCents,
      method: parsed.data.method,
      processorReference,
      collectedByStaffId: user.id,
    },
  });

  await logAction({
    actorId: user.id,
    action: "PAYMENT_RECORDED",
    targetType: "Payment",
    targetId: payment.id,
    after: { appointmentId: id, amountCents, method: parsed.data.method },
  });

  return NextResponse.redirect(new URL(`/billing/${id}`, request.url), 303);
}
