import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";

export const dynamic = "force-dynamic";

export default async function RecoveryPage({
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

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: true,
      owner: true,
      recoveryRecord: { include: { vitalEntries: { orderBy: { recordedAt: "asc" } }, clearedByStaff: true } },
    },
  });
  if (!appointment) notFound();

  const record = appointment.recoveryRecord;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
        Recovery notes: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!record ? (
        <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Start recovery</h2>
          <form action={`/api/appointments/${id}/recovery`} method="POST">
            <button
              type="submit"
              className="rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
            >
              Patient arrived in recovery
            </button>
          </form>
        </section>
      ) : (
        <div className="mt-6 space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Vitals</h2>
            {record.vitalEntries.length > 0 && (
              <div className="mb-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Time</th>
                      <th className="py-2 pr-4 font-medium">Temp</th>
                      <th className="py-2 pr-4 font-medium">HR</th>
                      <th className="py-2 pr-4 font-medium">RR</th>
                      <th className="py-2 pr-4 font-medium">MM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {record.vitalEntries.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 pr-4 text-neutral-600">
                          {new Date(v.recordedAt).toLocaleTimeString()}
                        </td>
                        <td className="py-2 pr-4 text-neutral-600">{v.temperatureF?.toString() ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{v.heartRate ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{v.respiratoryRate ?? "—"}</td>
                        <td className="py-2 pr-4 text-neutral-600">{v.mucousMembranes ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <form
              action={`/api/appointments/${id}/recovery/vitals`}
              method="POST"
              className="grid grid-cols-2 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-4"
            >
              <NumberField label="Temp (°F)" name="temperatureF" step="0.1" />
              <NumberField label="Heart rate" name="heartRate" />
              <NumberField label="Resp. rate" name="respiratoryRate" />
              <TextField label="Mucous membranes" name="mucousMembranes" />
              <button
                type="submit"
                className="col-span-2 rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-4"
              >
                Record vitals
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Notes</h2>
            <form action={`/api/appointments/${id}/recovery`} method="POST" className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Pain score (0-10)" name="painScore" />
              </div>
              <TextAreaField label="Incision notes" name="incisionNotes" defaultValue={record.incisionNotes} />
              <TextAreaField label="Bleeding notes" name="bleedingNotes" defaultValue={record.bleedingNotes} />
              <TextAreaField
                label="Additional medications"
                name="additionalMedicationsNotes"
                defaultValue={record.additionalMedicationsNotes}
              />
              <TextAreaField
                label="Complications"
                name="complicationsNotes"
                defaultValue={record.complicationsNotes}
              />
              <TextAreaField
                label="Alertness / mobility"
                name="alertnessMobilityNotes"
                defaultValue={record.alertnessMobilityNotes}
              />
              <button
                type="submit"
                className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
              >
                Save notes
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Discharge readiness</h2>
            {record.clearedForDischargeAt ? (
              <p className="text-sm text-neutral-600">
                Cleared by <strong>{record.clearedByStaff?.name}</strong> at{" "}
                {new Date(record.clearedForDischargeAt).toLocaleTimeString()}.
              </p>
            ) : (
              <form action={`/api/appointments/${id}/recovery/clear`} method="POST">
                <button
                  type="submit"
                  className="rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
                >
                  Clear for discharge
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function NumberField({ label, name, step }: { label: string; name: string; step?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type="number"
        step={step}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function TextField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type="text"
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function TextAreaField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <textarea
        name={name}
        rows={2}
        defaultValue={defaultValue ?? ""}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
