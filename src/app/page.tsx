import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Stage 1 placeholder dashboard — proves the schema/DB connection works.
 * Real registration, scheduling, and check-in UI come next; this is the
 * foundation, not the finished clinic-day experience. */
export default async function DashboardPage() {
  const [ownerCount, patientCount, appointmentCount] = await Promise.all([
    prisma.owner.count({ where: { voidedAt: null } }),
    prisma.patient.count({ where: { voidedAt: null } }),
    prisma.appointment.count(),
  ]);

  const stats = [
    { label: "Owners", value: ownerCount },
    { label: "Patients", value: patientCount },
    { label: "Appointments", value: appointmentCount },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-bold text-brand-teal">Animal Aid Alliance</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Spay &amp; neuter clinic EMR — Stage 1 foundation
      </p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-neutral-200 bg-white p-6 text-center shadow-sm"
          >
            <p className="text-3xl font-bold text-brand-pink">{stat.value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
