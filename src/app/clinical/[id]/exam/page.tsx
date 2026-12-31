import { notFound, redirect } from "next/navigation";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";
import { canSignClinicalRecord } from "@/lib/auth/permissions";
import { toLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";

export const dynamic = "force-dynamic";

const FINDING_OPTIONS = [
  { value: "", label: "Not examined" },
  { value: "NORMAL", label: "Normal" },
  { value: "ABNORMAL", label: "Abnormal" },
  { value: "COULD_NOT_EXAM", label: "Could not examine" },
];

export default async function ExamPage({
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
    include: { patient: true, owner: true, preOpExam: true },
  });
  if (!appointment) notFound();

  if (appointment.preOpExam) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        <ClinicalGateBanner />
        <h1 className="mt-6 text-xl font-semibold text-neutral-900 sm:text-2xl">
          Pre-op exam: {appointment.patient.name}
        </h1>
        <p className="mt-4 rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-500 shadow-sm">
          This exam is signed and can&rsquo;t be changed. Decision:{" "}
          <strong>{appointment.preOpExam.decision ? toLabel(appointment.preOpExam.decision) : "Not recorded"}</strong>.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-semibold text-neutral-900 sm:text-2xl">
        Pre-op exam: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        Owner: {appointment.owner.firstName} {appointment.owner.lastName}. Only a
        veterinarian can sign this record.
      </p>

      {!canSignClinicalRecord(user.role) && (
        <ReadOnlyNotice>
          This page is view only for your account:
          only a veterinarian login can sign this exam.
        </ReadOnlyNotice>
      )}

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form action={`/api/appointments/${id}/exam`} method="POST" className="mt-6 space-y-6">
        <Section title="Vitals">
          <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-4">
            <NumberField label="Weight (lb)" name="weightLb" step="0.1" />
            <NumberField label="Temp (°F)" name="temperatureF" step="0.1" />
            <NumberField label="Pulse (bpm)" name="pulseBpm" />
            <NumberField label="Respiratory rate" name="respiratoryRate" />
          </div>
        </Section>

        <Section title="TPR / Subjective / Objective">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FindingField label="TPR" name="tpr" />
            <FindingField label="Subjective" name="subjective" />
            <FindingField label="Objective" name="objective" />
          </div>
        </Section>

        <Section title="Extended exam">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FindingField label="General appearance" name="generalAppearance" />
            <FindingField label="Oral cavity and teeth" name="oralCavity" />
            <FindingField label="Eyes" name="eyes" />
            <FindingField label="Ears" name="ears" />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextField label="Mucous membranes" name="mucousMembranes" />
            <TextField label="Capillary refill" name="capillaryRefill" />
            <TextField label="Hydration" name="hydration" />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField label="Body condition score (1-9)" name="bodyConditionScore" />
            <NumberField label="ASA risk class (1-5)" name="asaRiskClass" />
          </div>
          <div className="mt-4">
            <TextAreaField label="Heart and lung assessment" name="heartLungAssessment" />
          </div>
        </Section>

        <Section title="Reproductive status observed">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Check label="Pregnant" name="isPregnant" />
            <Check label="In heat" name="isInHeat" />
            <Check label="Lactating" name="isLactating" />
            <Check label="Cryptorchid" name="isCryptorchid" />
          </div>
        </Section>

        <Section title="Decision">
          <TextAreaField label="Abnormalities and notes" name="abnormalitiesNotes" />
          <div className="mt-4">
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Decision <span className="text-red-500">*</span>
            </label>
            <select
              name="decision"
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm sm:w-64"
            >
              <option value="APPROVED">Approved for surgery</option>
              <option value="DEFERRED">Deferred (medical hold)</option>
              <option value="DECLINED">Declined (medical hold)</option>
            </select>
          </div>
          <div className="mt-4">
            <TextField label="Reason for decision (required if deferred or declined)" name="decisionReason" />
          </div>
        </Section>

        <button
          type="submit"
          className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-brand-pink-dark hover:shadow-md sm:w-auto"
        >
          Sign exam
        </button>
      </form>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
      <h2 className="mb-4 font-semibold text-neutral-900">{title}</h2>
      {children}
    </section>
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

function FindingField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <select
        name={name}
        defaultValue=""
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      >
        {FINDING_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Check({ label, name }: { label: string; name: string }) {
  return (
    <label className="flex items-center gap-2 text-sm text-neutral-700">
      <input type="checkbox" name={name} className="h-4 w-4 rounded border-neutral-300" />
      {label}
    </label>
  );
}
