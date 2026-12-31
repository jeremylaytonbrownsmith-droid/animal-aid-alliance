import { notFound, redirect } from "next/navigation";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";
import { SignaturePad } from "@/components/SignaturePad";

export const dynamic = "force-dynamic";

export default async function DischargePage({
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
      dischargeRecord: true,
      prescriptions: { include: { medication: true } },
      recoveryRecord: true,
    },
  });
  if (!appointment) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-semibold text-neutral-900 sm:text-2xl">
        Discharge form: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        Owner: {appointment.owner.firstName} {appointment.owner.lastName}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      {appointment.dischargeRecord ? (
        <p className="mt-6 rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-500 shadow-sm">
          Discharged. Acknowledged by{" "}
          <strong>{appointment.dischargeRecord.acknowledgedByName}</strong> at{" "}
          {formatDateTime(appointment.dischargeRecord.acknowledgedAt!)}.
        </p>
      ) : !appointment.recoveryRecord?.clearedForDischargeAt ? (
        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-6 py-8 text-center text-amber-700 shadow-sm">
          This patient hasn&rsquo;t been cleared for discharge from recovery yet.
        </p>
      ) : (
        <div className="mt-6 space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Take-home summary</h2>
            {appointment.prescriptions.filter((rx) => rx.isTakeHome).length === 0 ? (
              <p className="text-sm text-neutral-500">No take-home medications on this visit.</p>
            ) : (
              <ul className="space-y-1 text-sm text-neutral-700">
                {appointment.prescriptions
                  .filter((rx) => rx.isTakeHome)
                  .map((rx) => (
                    <li key={rx.id}>
                      {rx.medication.genericName} — {rx.dose} {rx.frequency} for {rx.duration}
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold text-neutral-900">Owner acknowledgment</h2>
            <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <strong>Draft wording, pending legal review.</strong> I acknowledge receipt of my
              animal and the take-home instructions above, and that I understand the medications
              and follow-up care described.
            </p>
            <form action={`/api/appointments/${id}/discharge`} method="POST" className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                  Name of owner or person picking up <span className="text-red-500">*</span>
                </label>
                <input
                  name="acknowledgedByName"
                  type="text"
                  required
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm sm:w-80"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                  Signature <span className="text-red-500">*</span>
                </label>
                <SignaturePad name="signatureDataUrl" required />
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-brand-pink-dark hover:shadow-md sm:w-auto"
              >
                Complete discharge
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
