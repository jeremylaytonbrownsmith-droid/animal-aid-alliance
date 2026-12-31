import Link from "next/link";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";

export const dynamic = "force-dynamic";

export default async function PrescriptionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const { error } = await searchParams;

  const [appointment, medications] = await Promise.all([
    prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        owner: true,
        prescriptions: { include: { medication: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.medication.findMany({ where: { active: true }, orderBy: { genericName: "asc" } }),
  ]);
  if (!appointment) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
        Prescriptions: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName} &middot; Only a
        veterinarian can write prescriptions.
      </p>

      {!canSignClinicalRecord(user.role) && (
        <ReadOnlyNotice>
          You can look through this page, but only a veterinarian login can write a prescription.
        </ReadOnlyNotice>
      )}

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <div className="mt-6 space-y-6">
        {appointment.prescriptions.length > 0 && (
          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">On this visit</h2>
            <ul className="space-y-2">
              {appointment.prescriptions.map((rx) => (
                <li
                  key={rx.id}
                  className="flex flex-col gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span>
                    <span className="font-medium text-neutral-900">{rx.medication.genericName}</span>{" "}
                    <span className="text-neutral-500">
                      {rx.dose} {rx.route} {rx.frequency} &middot; {rx.duration} &middot; qty {rx.quantity}
                    </span>
                    {rx.medication.controlledSubstance && (
                      <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Controlled substance
                      </span>
                    )}
                    {!rx.isTakeHome && (
                      <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-600">
                        Administered on-site
                      </span>
                    )}
                  </span>
                  {rx.isTakeHome && (
                    <span className="flex items-center gap-2">
                      <Link
                        href={`/rx-label/${rx.id}`}
                        className="rounded-md border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-600 transition-colors duration-150 hover:bg-neutral-100"
                      >
                        Print label
                      </Link>
                      {rx.dispensedAt ? (
                        <span className="text-xs text-neutral-400">Dispensed</span>
                      ) : (
                        <form action={`/api/prescriptions/${rx.id}/dispense`} method="POST">
                          <button
                            type="submit"
                            className="rounded-md border border-brand-teal-bright px-3 py-1 text-xs font-medium text-brand-teal transition-colors duration-150 hover:bg-brand-slate-tint"
                          >
                            Mark dispensed
                          </button>
                        </form>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Write a prescription</h2>
          <form
            action={`/api/appointments/${id}/prescriptions`}
            method="POST"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Medication <span className="text-red-500">*</span>
              </label>
              <select
                name="medicationId"
                required
                defaultValue=""
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="" disabled>
                  Select medication…
                </option>
                {medications.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.genericName} {m.controlledSubstance ? "(controlled)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <TextField label="Strength" name="strength" />
            <TextField label="Dose" name="dose" required />
            <TextField label="Route" name="route" required />
            <TextField label="Frequency" name="frequency" required />
            <TextField label="Duration" name="duration" required />
            <TextField label="Quantity" name="quantity" required />
            <NumberField label="Refills" name="refills" />
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input type="checkbox" name="isTakeHome" defaultChecked className="h-4 w-4 rounded border-neutral-300" />
              Take-home (uncheck if administered on-site only)
            </label>
            <div className="sm:col-span-2 lg:col-span-3">
              <TextAreaField label="Owner instructions" name="ownerInstructions" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <TextAreaField label="Precautions" name="precautions" />
            </div>
            <button
              type="submit"
              className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-2 lg:col-span-3"
            >
              Write prescription
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function TextField({ label, name, required }: { label: string; name: string; required?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        name={name}
        type="text"
        required={required}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function NumberField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type="number"
        defaultValue={0}
        min={0}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function TextAreaField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <textarea
        name={name}
        rows={2}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
