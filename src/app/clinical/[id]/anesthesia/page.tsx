import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";
import { DoseRangeFields } from "@/components/DoseRangeFields";

export const dynamic = "force-dynamic";

export default async function AnesthesiaPage({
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

  const [appointment, clinicalStaff] = await Promise.all([
    prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        owner: true,
        anesthesiaRecord: {
          include: {
            drugEntries: { orderBy: { id: "asc" } },
            monitoringEntries: { orderBy: { recordedAt: "asc" } },
            prescribingVeterinarian: true,
          },
        },
      },
    }),
    prisma.appUser.findMany({
      where: { role: { in: ["VETERINARIAN", "CLINIC_DIRECTOR", "REGISTERED_VET_TECH", "VET_ASSISTANT", "SUPERVISED_STUDENT"] }, active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!appointment) notFound();

  const record = appointment.anesthesiaRecord;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
        Anesthesia record: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      {!record ? (
        <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Open an anesthesia record</h2>
          <p className="mb-4 text-sm text-neutral-500">
            Only a veterinarian can open this record for an appointment.
          </p>
          <form action={`/api/appointments/${id}/anesthesia`} method="POST" className="space-y-4">
            <textarea
              name="notes"
              rows={2}
              placeholder="Notes (optional)"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
            >
              Open record
            </button>
          </form>
        </section>
      ) : (
        <div className="mt-6 space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">
              Drug entries &middot; prescribed by {record.prescribingVeterinarian.name}
            </h2>

            {record.drugEntries.length > 0 && (
              <div className="mb-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Medication</th>
                      <th className="py-2 pr-4 font-medium">Calculated</th>
                      <th className="py-2 pr-4 font-medium">Actual</th>
                      <th className="py-2 pr-4 font-medium">Route</th>
                      <th className="py-2 pr-4 font-medium">Administered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {record.drugEntries.map((drug) => (
                      <tr key={drug.id}>
                        <td className="py-2 pr-4 font-medium text-neutral-900">{drug.medicationName}</td>
                        <td className="py-2 pr-4 text-neutral-600">
                          {drug.calculatedDose.toString()} mg / {drug.calculatedVolume.toString()} ml
                        </td>
                        <td className="py-2 pr-4 text-neutral-600">
                          {drug.actualDose ? `${drug.actualDose.toString()} mg / ${drug.actualVolume?.toString()} ml` : "—"}
                        </td>
                        <td className="py-2 pr-4 text-neutral-600">{drug.route}</td>
                        <td className="py-2 pr-4 text-neutral-600">
                          {drug.administeredAt ? new Date(drug.administeredAt).toLocaleTimeString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form
              action={`/api/appointments/${id}/anesthesia/drugs`}
              method="POST"
              className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <DoseRangeFields />
              <TextField label="Concentration (label)" name="concentration" required />
              <NumberField label="Patient weight (kg)" name="weightKg" step="0.01" required />
              <NumberField label="Concentration (mg/ml)" name="concentrationMgPerMl" step="0.01" required />
              <TextField label="Route" name="route" required />
              <TextField label="Lot number" name="lotNumber" />
              <NumberField label="Actual dose given (mg)" name="actualDose" step="0.001" />
              <NumberField label="Actual volume given (ml)" name="actualVolume" step="0.001" />
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                  Verified by <span className="text-red-500">*</span>
                </label>
                <select
                  name="verifiedByStaffId"
                  required
                  defaultValue=""
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
                >
                  <option value="" disabled>
                    Select staff…
                  </option>
                  {clinicalStaff.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <TextField label="Notes" name="notes" />
              </div>
              <button
                type="submit"
                className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-2 lg:col-span-4"
              >
                Record drug entry
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Monitoring</h2>

            {record.monitoringEntries.length > 0 && (
              <div className="mb-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Time</th>
                      <th className="py-2 pr-4 font-medium">HR</th>
                      <th className="py-2 pr-4 font-medium">RR</th>
                      <th className="py-2 pr-4 font-medium">SpO2</th>
                      <th className="py-2 pr-4 font-medium">Depth</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {record.monitoringEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2 pr-4 text-neutral-600">
                          {new Date(entry.recordedAt).toLocaleTimeString()}
                        </td>
                        <td className="py-2 pr-4 text-neutral-600">{entry.heartRate ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{entry.respiratoryRate ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{entry.spo2 ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{entry.depth ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form
              action={`/api/appointments/${id}/anesthesia/monitoring`}
              method="POST"
              className="grid grid-cols-2 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-4"
            >
              <NumberField label="Heart rate" name="heartRate" />
              <NumberField label="Resp. rate" name="respiratoryRate" />
              <NumberField label="SpO2" name="spo2" />
              <TextField label="Depth" name="depth" />
              <button
                type="submit"
                className="col-span-2 rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-4"
              >
                Record vitals
              </button>
            </form>
          </section>
        </div>
      )}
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

function NumberField({
  label,
  name,
  step,
  required,
}: {
  label: string;
  name: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        name={name}
        type="number"
        step={step}
        required={required}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
