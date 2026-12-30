import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateAge, formatAge } from "@/lib/patients/age";

export const dynamic = "force-dynamic";

const CLINICAL_ROUTES: Record<string, { path: string; label: string }[]> = {
  PRE_OP: [{ path: "exam", label: "Exam" }],
  ANESTHESIA: [{ path: "anesthesia", label: "Anesthesia" }],
  SURGERY: [{ path: "surgery", label: "Surgery" }],
  VACCINATION_MICROCHIP: [{ path: "vaccination", label: "Vaccines" }],
  RECOVERY: [
    { path: "recovery", label: "Recovery" },
    { path: "prescriptions", label: "Rx" },
  ],
  READY_FOR_DISCHARGE: [{ path: "discharge", label: "Discharge" }],
};

export default async function PatientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      owner: true,
      appointments: { orderBy: { scheduledDate: "desc" } },
      vaccinationRecords: { orderBy: { administrationDate: "desc" }, include: { rabiesCertificate: true } },
      microchipRecords: { orderBy: { createdAt: "desc" } },
      prescriptions: { orderBy: { createdAt: "desc" }, include: { medication: true } },
      complicationFollowUps: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!patient || patient.voidedAt) notFound();

  const age = patient.birthDateActual
    ? formatAge(calculateAge(patient.birthDateActual, false))
    : patient.birthDateEstimated
      ? formatAge(calculateAge(patient.birthDateEstimated, true))
      : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <Link href={`/owners/${patient.owner.id}`} className="text-xs font-medium text-brand-teal hover:underline">
        ← {patient.owner.firstName} {patient.owner.lastName}
      </Link>
      <h1 className="mt-2 text-xl font-bold text-brand-teal sm:text-2xl">{patient.name}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {patient.species.toLowerCase()}
        {patient.primaryBreed && ` · ${patient.primaryBreed}`}
        {age && ` · ${age}`}
        {patient.weightLb && ` · ${patient.weightLb} lb`}
        {patient.microchipNumber && ` · chip ${patient.microchipNumber}`}
      </p>

      {(patient.medicalAlerts || patient.allergyAlerts || patient.behavioralAlerts) && (
        <section className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-sm">
          {patient.medicalAlerts && <p>⚠ Medical: {patient.medicalAlerts}</p>}
          {patient.allergyAlerts && <p>⚠ Allergies: {patient.allergyAlerts}</p>}
          {patient.behavioralAlerts && <p>⚠ Behavioral: {patient.behavioralAlerts}</p>}
        </section>
      )}

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">
          Appointment history <span className="font-normal text-neutral-400">({patient.appointments.length})</span>
        </h2>
        {patient.appointments.length === 0 ? (
          <p className="text-sm text-neutral-500">No appointments on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {patient.appointments.map((apt) => (
              <li key={apt.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <span className="font-medium text-neutral-900">{apt.appointmentType.toLowerCase()}</span>
                  <span className="ml-2 text-xs text-neutral-400">{new Date(apt.scheduledDate).toLocaleDateString()}</span>
                  <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
                    {apt.status.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/billing/${apt.id}`}
                    className="rounded-md border border-brand-pink px-2 py-1 text-xs font-medium text-brand-pink transition-colors duration-150 hover:bg-brand-pink/10"
                  >
                    Billing
                  </Link>
                  {(CLINICAL_ROUTES[apt.status] ?? []).map((route) => (
                    <Link
                      key={route.path}
                      href={`/clinical/${apt.id}/${route.path}`}
                      className="rounded-md border border-brand-teal-bright px-2 py-1 text-xs font-medium text-brand-teal transition-colors duration-150 hover:bg-brand-slate-tint"
                    >
                      {route.label}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">
          Vaccination history <span className="font-normal text-neutral-400">({patient.vaccinationRecords.length})</span>
        </h2>
        {patient.vaccinationRecords.length === 0 ? (
          <p className="text-sm text-neutral-500">No vaccinations on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {patient.vaccinationRecords.map((v) => (
              <li key={v.id} className="py-2">
                <p className="text-neutral-700">
                  {v.vaccineType.replaceAll("_", " ")} &middot; {v.product} &middot;{" "}
                  {new Date(v.administrationDate).toLocaleDateString()}
                  {v.nextDueDate && ` · next due ${new Date(v.nextDueDate).toLocaleDateString()}`}
                </p>
                {v.rabiesCertificate && (
                  <Link href={`/rabies-certificate/${v.rabiesCertificate.id}`} className="block text-xs text-brand-teal hover:underline">
                    Rabies certificate #{v.rabiesCertificate.certificateNumber}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">
          Microchips <span className="font-normal text-neutral-400">({patient.microchipRecords.length})</span>
        </h2>
        {patient.microchipRecords.length === 0 ? (
          <p className="text-sm text-neutral-500">No microchip on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {patient.microchipRecords.map((m) => (
              <li key={m.id} className="py-2 text-neutral-700">
                {m.chipNumber}
                {m.manufacturer && ` · ${m.manufacturer}`}
                {m.implantedAt && ` · implanted ${new Date(m.implantedAt).toLocaleDateString()}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">
          Prescriptions <span className="font-normal text-neutral-400">({patient.prescriptions.length})</span>
        </h2>
        {patient.prescriptions.length === 0 ? (
          <p className="text-sm text-neutral-500">No prescriptions on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {patient.prescriptions.map((rx) => (
              <li key={rx.id} className="py-2 text-neutral-700">
                {rx.medication.genericName} — {rx.dose} {rx.frequency} for {rx.duration}
                {rx.medication.controlledSubstance && (
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                    Controlled substance
                  </span>
                )}
                <span className="ml-2 text-xs text-neutral-400">{new Date(rx.createdAt).toLocaleDateString()}</span>
                {rx.isTakeHome && (
                  <Link href={`/rx-label/${rx.id}`} className="ml-2 text-xs font-medium text-brand-teal hover:underline">
                    Print label
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {patient.complicationFollowUps.length > 0 && (
        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-amber-900">
            Complications / follow-ups <span className="font-normal text-amber-600">({patient.complicationFollowUps.length})</span>
          </h2>
          <ul className="divide-y divide-amber-100 text-sm">
            {patient.complicationFollowUps.map((c) => (
              <li key={c.id} className="py-2 text-amber-900">
                {c.complicationType ?? "Complication"} &middot; {new Date(c.contactAt).toLocaleDateString()}
                {c.severity && ` · severity: ${c.severity}`}
                {c.closedAt ? " · resolved" : " · open"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
