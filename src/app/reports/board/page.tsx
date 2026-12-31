import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateDailySummary, type SummaryAppointment } from "@/lib/reporting/daily-summary";
import { isPeriodKey, resolvePeriod, type PeriodKey } from "@/lib/reporting/period";
import { lastNMonthKeys, monthKey, sumCentsByMonth } from "@/lib/reporting/monthly-rollup";
import { COLLECTED_PAYMENTS } from "@/lib/billing/collected";
import { formatCents, formatMonth } from "@/lib/format";
import { PeriodPicker } from "./PeriodPicker";

export const dynamic = "force-dynamic";

const TREND_MONTHS = 6;

const TILES: { key: keyof ReturnType<typeof calculateDailySummary>; label: string; accent: string }[] = [
  { key: "total", label: "Total appointments", accent: "#1a5c60" },
  { key: "successfulSurgeries", label: "Successful surgeries", accent: "#16a34a" },
  { key: "wellness", label: "Wellness visits", accent: "#0891b2" },
  { key: "rechecks", label: "Rechecks", accent: "#7c3aed" },
  { key: "declined", label: "Declined", accent: "#64748b" },
  { key: "deaths", label: "Passed away", accent: "#64748b" },
  { key: "cancelledOrNoShow", label: "Cancelled or no-show", accent: "#ea580c" },
];

async function loadSummaryForRange(start: Date, end: Date) {
  const appointments = await prisma.appointment.findMany({
    where: { scheduledDate: { gte: start, lt: end } },
    include: { preOpExam: true, surgicalRecord: true },
  });
  const input: SummaryAppointment[] = appointments.map((apt) => ({
    status: apt.status,
    appointmentType: apt.appointmentType,
    preOpExamDecision: apt.preOpExam?.decision ?? null,
    surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
  }));
  return { appointments, summary: calculateDailySummary(input) };
}

export default async function BoardReportPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { period: periodParam } = await searchParams;
  const period: PeriodKey = isPeriodKey(periodParam) ? periodParam : "this-month";

  const now = new Date();
  const { start, end, label } = resolvePeriod(period, now);

  const trendMonthKeys = lastNMonthKeys(now, TREND_MONTHS);
  const trendStart = new Date(now.getFullYear(), now.getMonth() - (TREND_MONTHS - 1), 1);
  const trendEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [{ summary }, revenueAgg, unwitnessedWasteCount, medicalHoldCount, trendAppointments, trendPayments] =
    await Promise.all([
      loadSummaryForRange(start, end),
      prisma.payment.aggregate({
        where: { ...COLLECTED_PAYMENTS, collectedAt: { gte: start, lt: end } },
        _sum: { amountCents: true },
      }),
      prisma.inventoryTransaction.count({
        where: {
          type: "WASTED",
          witnessedByStaffId: null,
          inventoryItem: { controlledSubstance: true },
          createdAt: { gte: start, lt: end },
        },
      }),
      prisma.appointment.count({ where: { status: "MEDICAL_HOLD" } }),
      prisma.appointment.findMany({
        where: { scheduledDate: { gte: trendStart, lt: trendEnd } },
        include: { preOpExam: true, surgicalRecord: true },
      }),
      prisma.payment.findMany({
        where: { ...COLLECTED_PAYMENTS, collectedAt: { gte: trendStart, lt: trendEnd } },
        select: { amountCents: true, collectedAt: true },
      }),
    ]);

  const revenueCents = revenueAgg._sum.amountCents ?? 0;

  const revenueByMonth = sumCentsByMonth(
    trendPayments.map((p) => ({ monthKey: monthKey(p.collectedAt), amountCents: p.amountCents })),
  );
  const trendRows = trendMonthKeys.map((key) => {
    const monthAppointments: SummaryAppointment[] = trendAppointments
      .filter((apt) => monthKey(apt.scheduledDate) === key)
      .map((apt) => ({
        status: apt.status,
        appointmentType: apt.appointmentType,
        preOpExamDecision: apt.preOpExam?.decision ?? null,
        surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
      }));
    return {
      month: key,
      summary: calculateDailySummary(monthAppointments),
      revenueCents: revenueByMonth.get(key) ?? 0,
    };
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">Board report</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Monthly, quarterly, and yearly totals for the board. For a single day, see the{" "}
            <Link href="/reports" className="text-brand-teal hover:underline">
              daily operations report
            </Link>.
          </p>
        </div>
        <a
          href="/api/reports/board/export"
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors duration-150 hover:bg-neutral-100"
        >
          Export CSV
        </a>
      </div>

      <div className="mt-6">
        <PeriodPicker active={period} />
      </div>

      <h2 className="mt-6 text-sm font-semibold text-neutral-500">{label}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          style={{ borderLeftColor: "#e8368f" }}
          className="rounded-xl border border-neutral-200 border-l-4 bg-white p-4 shadow-sm"
        >
          <p className="text-xs font-semibold text-neutral-500">Revenue collected</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">{formatCents(revenueCents)}</p>
          <p className="mt-1 text-xs text-neutral-500">Excludes waived fees</p>
        </div>
        {TILES.map((tile) => (
          <div
            key={tile.key}
            style={{ borderLeftColor: tile.accent }}
            className="rounded-xl border border-neutral-200 border-l-4 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-semibold text-neutral-500">{tile.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">{summary[tile.key]}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold text-neutral-900">Last {TREND_MONTHS} months</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-xs text-neutral-500">
                <th className="py-2 pr-4">Month</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Surgeries</th>
                <th className="py-2 pr-4">Wellness</th>
                <th className="py-2 pr-4">Rechecks</th>
                <th className="py-2 pr-4">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {trendRows.map((row) => (
                <tr key={row.month} className="border-b border-neutral-50">
                  <td className="py-2 pr-4 font-medium text-neutral-900">{formatMonth(row.month)}</td>
                  <td className="py-2 pr-4 text-neutral-700">{row.summary.total}</td>
                  <td className="py-2 pr-4 text-neutral-700">{row.summary.successfulSurgeries}</td>
                  <td className="py-2 pr-4 text-neutral-700">{row.summary.wellness}</td>
                  <td className="py-2 pr-4 text-neutral-700">{row.summary.rechecks}</td>
                  <td className="py-2 pr-4 text-neutral-700">{formatCents(row.revenueCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold text-neutral-900">Governance and risk</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Items that require board oversight.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <Link
            href="/inventory"
            className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3 text-sm transition-colors duration-150 hover:bg-brand-slate-tint"
          >
            <span>
              Unwitnessed controlled-substance waste <span className="text-neutral-400">({label.toLowerCase()})</span>
            </span>
            <span className={`font-semibold ${unwitnessedWasteCount > 0 ? "text-red-600" : "text-neutral-400"}`}>
              {unwitnessedWasteCount}
            </span>
          </Link>
          <Link
            href="/board"
            className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3 text-sm transition-colors duration-150 hover:bg-brand-slate-tint"
          >
            <span>
              Patients currently on medical hold <span className="text-neutral-400">(right now)</span>
            </span>
            <span className={`font-semibold ${medicalHoldCount > 0 ? "text-red-600" : "text-neutral-400"}`}>
              {medicalHoldCount}
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}
