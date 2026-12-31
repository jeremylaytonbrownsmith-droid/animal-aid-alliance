import { notFound, redirect } from "next/navigation";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { toLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";

export const dynamic = "force-dynamic";

export default async function SurgeryPage({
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

  const [appointment, staff] = await Promise.all([
    prisma.appointment.findUnique({
      where: { id },
      include: { patient: true, owner: true, surgicalRecord: true },
    }),
    prisma.appUser.findMany({
      where: { role: { in: ["VETERINARIAN", "CLINIC_DIRECTOR", "REGISTERED_VET_TECH", "VET_ASSISTANT"] }, active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!appointment) notFound();

  if (appointment.surgicalRecord) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        <ClinicalGateBanner />
        <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
          Surgery record: {appointment.patient.name}
        </h1>
        <p className="mt-4 rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-500 shadow-sm">
          This surgery record is signed and can&rsquo;t be changed. Procedure:{" "}
          <strong>{appointment.surgicalRecord.procedure}</strong>. Outcome:{" "}
          <strong>{appointment.surgicalRecord.outcome ? toLabel(appointment.surgicalRecord.outcome) : "Not recorded"}</strong>.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
        Surgery record: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName} &middot; Only a
        veterinarian can sign this record. Nothing is filled in for you, so please enter every finding.
      </p>

      {!canSignClinicalRecord(user.role) && (
        <ReadOnlyNotice>
          You can look through this page, but only a veterinarian login can sign this record.
        </ReadOnlyNotice>
      )}

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <form action={`/api/appointments/${id}/surgery`} method="POST" className="mt-6 space-y-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Procedure</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField label="Procedure" name="procedure" required />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">Assistant</label>
              <select
                name="assistantId"
                defaultValue=""
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="">None</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div />
            <DateTimeField label="Surgery start" name="surgeryStartAt" />
            <DateTimeField label="Surgery end" name="surgeryEndAt" />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Technique &amp; findings</h2>
          <div className="space-y-4">
            <TextAreaField label="Technique notes" name="techniqueNotes" />
            <TextAreaField label="Findings" name="findings" />
            <TextField label="Pregnancy / cryptorchid status (if applicable)" name="pregnancyOrCryptorchidStatus" />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Closure</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextField label="Suture type" name="sutureType" />
            <TextField label="Suture size" name="sutureSize" />
            <TextField label="Tattoo location" name="tattooLocation" />
          </div>
          <div className="mt-4">
            <TextAreaField label="Closure notes" name="closureNotes" />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Outcome</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField label="Additional procedures performed" name="additionalProcedures" />
            <NumberField label="Estimated blood loss (ml)" name="estimatedBloodLossMl" step="0.1" />
          </div>
          <div className="mt-4 space-y-4">
            <TextAreaField label="Complications" name="complications" />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Outcome <span className="text-red-500">*</span>
              </label>
              <select
                name="outcome"
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm sm:w-64"
              >
                <option value="UNEVENTFUL">Uneventful</option>
                <option value="COMPLICATED">Complicated</option>
                <option value="ABORTED">Aborted</option>
                <option value="DECEASED">Patient died during or as a result of this procedure</option>
              </select>
            </div>
            <TextAreaField label="Post-op orders" name="postOpOrders" />
          </div>
        </section>

        <button
          type="submit"
          className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
        >
          Sign surgical record
        </button>
      </form>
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

function DateTimeField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type="datetime-local"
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
