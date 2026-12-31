import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateDailySummary, REPORT_FILTERS, type SummaryAppointment } from "@/lib/reporting/daily-summary";
import { localDateKey } from "@/lib/time/clinic-time";
import { ReportDatePicker } from "./ReportDatePicker";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  CHECKED_IN: "Checked in",
  PRE_OP: "Pre-op",
  ANESTHESIA: "Anesthesia",
  SURGERY: "Surgery",
  VACCINATION_MICROCHIP: "Vaccination/microchip",
  RECOVERY: "Recovery",
  READY_FOR_DISCHARGE: "Ready for discharge",
  DISCHARGED: "Discharged",
  MEDICAL_HOLD: "Medical hold",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
  SCHEDULED: "Scheduled",
};

const TILES: { key: string; label: string; accent: string; caption: (n: number) => string }[] = [
  { key: "total", label: "Total", accent: "#1a5c60", caption: () => "Appointments scheduled today" },
  { key: "pending", label: "Pending", accent: "#d97706", caption: () => "Still in progress or on hold" },
  { key: "declined", label: "Declined", accent: "#64748b", caption: () => "Declined at pre-op exam" },
  { key: "deaths", label: "Deaths", accent: "#dc2626", caption: (n) => (n === 0 ? "None today" : "Needs follow-up") },
  { key: "successfulSurgeries", label: "Successful surgeries", accent: "#16a34a", caption: () => "Spay/neuter completed" },
  { key: "wellness", label: "Wellness", accent: "#0891b2", caption: () => "Vaccine/microchip visits completed" },
  { key: "rechecks", label: "Rechecks", accent: "#7c3aed", caption: () => "Recheck visits completed" },
  { key: "cancelledOrNoShow", label: "Cancelled / no-show", accent: "#ea580c", caption: () => "Didn't happen today" },
];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ date?: string; f?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { date: dateParam, f: filter } = await searchParams;

  const date = dateParam ?? localDateKey(new Date());
  const startOfDay = new Date(`${date}T00:00:00`);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: { scheduledDate: { gte: startOfDay, lt: endOfDay } },
    include: { patient: true, owner: true, preOpExam: true, surgicalRecord: true },
    orderBy: { scheduledDate: "asc" },
  });

  const summaryInput: SummaryAppointment[] = appointments.map((apt) => ({
    status: apt.status,
    appointmentType: apt.appointmentType,
    preOpExamDecision: apt.preOpExam?.decision ?? null,
    surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
  }));
  const summary = calculateDailySummary(summaryInput);
  const counts: Record<string, number> = { ...summary };

  const activeFilter = filter ? REPORT_FILTERS[filter] : null;
  const rows = appointments.filter((apt) =>
    activeFilter
      ? activeFilter({
          status: apt.status,
          appointmentType: apt.appointmentType,
          preOpExamDecision: apt.preOpExam?.decision ?? null,
          surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
        })
      : true,
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Daily operations report</h1>
          <p className="mt-1 text-sm text-neutral-500">Spec section 21 — counts are this team&rsquo;s interpretation of the spec&rsquo;s categories; see DECISIONS.md.</p>
          <Link href="/reports/board" className="mt-1 inline-block text-xs font-semibold text-brand-teal-bright hover:underline">
            Board report (monthly/quarterly rollup) &rarr;
          </Link>
        </div>
        <ReportDatePicker date={date} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TILES.map((tile) => (
          <Link
            key={tile.key}
            href={tile.key === "total" ? `/reports?date=${date}` : `/reports?date=${date}&f=${tile.key}`}
            style={{ borderLeftColor: tile.accent }}
            className={`block rounded-xl border border-neutral-200 border-l-4 bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${filter === tile.key ? "ring-2 ring-offset-1" : ""}`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{tile.label}</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-neutral-900">{counts[tile.key]}</p>
            <p className="mt-1 text-xs text-neutral-400">{tile.caption(counts[tile.key])}</p>
          </Link>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-neutral-900">
            {filter ? `${TILES.find((t) => t.key === filter)?.label ?? "Filtered"} appointments` : "All appointments"}{" "}
            <span className="font-normal text-neutral-400">({rows.length})</span>
          </h2>
          <div className="flex items-center gap-3">
            {filter && (
              <Link href={`/reports?date=${date}`} className="text-xs font-medium text-brand-teal hover:underline">
                Clear filter
              </Link>
            )}
            <a
              href={`/api/reports/export?date=${date}${filter ? `&f=${filter}` : ""}`}
              className="rounded-md bg-brand-pink px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
            >
              Export CSV
            </a>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">No appointments match.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4">Patient</th>
                  <th className="py-2 pr-4">Owner</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((apt) => (
                  <tr key={apt.id} className="border-b border-neutral-50">
                    <td className="py-2 pr-4 font-medium text-neutral-900">{apt.patient.name}</td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {apt.owner.firstName} {apt.owner.lastName}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">{apt.appointmentType.toLowerCase()}</td>
                    <td className="py-2 pr-4 text-neutral-700">{LABELS[apt.status] ?? apt.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
