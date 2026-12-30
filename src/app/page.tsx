import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: "bg-neutral-100 text-neutral-600",
  CHECKED_IN: "bg-brand-slate-tint text-brand-teal",
  PRE_OP: "bg-amber-100 text-amber-700",
  ANESTHESIA: "bg-amber-100 text-amber-700",
  SURGERY: "bg-amber-100 text-amber-700",
  VACCINATION_MICROCHIP: "bg-amber-100 text-amber-700",
  RECOVERY: "bg-blue-100 text-blue-700",
  READY_FOR_DISCHARGE: "bg-emerald-100 text-emerald-700",
  DISCHARGED: "bg-emerald-100 text-emerald-700",
  MEDICAL_HOLD: "bg-red-100 text-red-700",
  CANCELLED: "bg-neutral-100 text-neutral-400",
  NO_SHOW: "bg-neutral-100 text-neutral-400",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const [ownerCount, patientCount, todaysAppointments] = await Promise.all([
    prisma.owner.count({ where: { voidedAt: null } }),
    prisma.patient.count({ where: { voidedAt: null } }),
    prisma.appointment.findMany({
      where: { scheduledDate: { gte: startOfToday, lt: endOfToday } },
      include: { patient: true, owner: true },
      orderBy: { scheduledDate: "asc" },
    }),
  ]);

  const stats = [
    { label: "Owners", value: ownerCount, href: "/owners" },
    { label: "Patients", value: patientCount, href: "/owners" },
    { label: "Today's appointments", value: todaysAppointments.length, href: "/reports" },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-2xl font-bold text-brand-teal sm:text-3xl">Animal Aid Alliance</h1>
      <p className="mt-1 text-sm text-neutral-500">Spay &amp; neuter clinic EMR</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-xl border border-neutral-200 bg-white p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <p className="text-3xl font-bold text-brand-pink">{stat.value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm sm:mt-8">
        <div className="border-b border-neutral-200 px-4 py-4 sm:px-6">
          <h2 className="font-semibold text-neutral-900">Today&rsquo;s schedule</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium sm:px-6">Patient</th>
                <th className="px-4 py-2 font-medium sm:px-6">Owner</th>
                <th className="px-4 py-2 font-medium sm:px-6">Type</th>
                <th className="px-4 py-2 font-medium sm:px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {todaysAppointments.map((appt) => (
                <tr key={appt.id} className="transition-colors duration-150 hover:bg-brand-slate-tint/40">
                  <td className="px-4 py-3 font-medium text-neutral-900 sm:px-6">
                    <Link href={`/patients/${appt.patient.id}`} className="hover:text-brand-teal hover:underline">
                      {appt.patient.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-neutral-600 sm:px-6">
                    {appt.owner.firstName} {appt.owner.lastName}
                  </td>
                  <td className="px-4 py-3 text-neutral-500 sm:px-6">{appt.appointmentType}</td>
                  <td className="px-4 py-3 sm:px-6">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[appt.status] ?? "bg-neutral-100 text-neutral-600"}`}
                    >
                      {appt.status.replaceAll("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
              {todaysAppointments.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-neutral-400">
                    No appointments scheduled for today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
