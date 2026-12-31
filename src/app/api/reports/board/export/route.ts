import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";
import { COLLECTED_PAYMENTS } from "@/lib/billing/collected";
import { calculateDailySummary, type SummaryAppointment } from "@/lib/reporting/daily-summary";
import { lastNMonthKeys, monthKey, sumCentsByMonth } from "@/lib/reporting/monthly-rollup";

const TREND_MONTHS = 6;

export async function GET() {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const now = new Date();
  const trendMonthKeys = lastNMonthKeys(now, TREND_MONTHS);
  const trendStart = new Date(now.getFullYear(), now.getMonth() - (TREND_MONTHS - 1), 1);
  const trendEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [appointments, payments] = await Promise.all([
    prisma.appointment.findMany({
      where: { scheduledDate: { gte: trendStart, lt: trendEnd } },
      include: { preOpExam: true, surgicalRecord: true },
    }),
    prisma.payment.findMany({
      where: { ...COLLECTED_PAYMENTS, collectedAt: { gte: trendStart, lt: trendEnd } },
      select: { amountCents: true, collectedAt: true },
    }),
  ]);

  const revenueByMonth = sumCentsByMonth(
    payments.map((p) => ({ monthKey: monthKey(p.collectedAt), amountCents: p.amountCents })),
  );

  const rows = trendMonthKeys.map((key) => {
    const monthAppointments: SummaryAppointment[] = appointments
      .filter((apt) => monthKey(apt.scheduledDate) === key)
      .map((apt) => ({
        status: apt.status,
        appointmentType: apt.appointmentType,
        preOpExamDecision: apt.preOpExam?.decision ?? null,
        surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
      }));
    const summary = calculateDailySummary(monthAppointments);
    return { month: key, summary, revenueCents: revenueByMonth.get(key) ?? 0 };
  });

  const csv = toCsv([
    ["Month", "Total", "Successful surgeries", "Wellness", "Rechecks", "Declined", "Deaths", "Cancelled/no-show", "Revenue (USD)"],
    ...rows.map((row) => [
      row.month,
      String(row.summary.total),
      String(row.summary.successfulSurgeries),
      String(row.summary.wellness),
      String(row.summary.rechecks),
      String(row.summary.declined),
      String(row.summary.deaths),
      String(row.summary.cancelledOrNoShow),
      (row.revenueCents / 100).toFixed(2),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="aaa-board-report-${monthKey(now)}.csv"`,
    },
  });
}
