import Link from "next/link";
import { formatDate } from "@/lib/format";
import { fileStorage } from "@/lib/storage/adapter";
import { toLabel } from "@/lib/labels";
import { CLINICAL_ROUTES } from "@/lib/scheduling/clinical-routes";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateAge, formatAge } from "@/lib/patients/age";

export const dynamic = "force-dynamic";

export default async function PatientRecordPage({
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
  const uploadsAvailable = await fileStorage.isAvailable();

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      owner: true,
      appointments: { orderBy: { scheduledDate: "desc" } },
      vaccinationRecords: { orderBy: { administrationDate: "desc" }, include: { rabiesCertificate: true } },
      microchipRecords: { orderBy: { createdAt: "desc" } },
      prescriptions: { orderBy: { createdAt: "desc" }, include: { medication: true } },
      complicationFollowUps: { orderBy: { createdAt: "desc" } },
      priorRecords: { orderBy: { uploadedAt: "desc" }, include: { uploadedByStaff: true } },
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
      <Link href={`/owners/${patient.owner.id}`} className="tap text-xs font-medium text-brand-teal hover:underline">
        ← {patient.owner.firstName} {patient.owner.lastName}
      </Link>
      <h1 className="mt-2 text-xl font-semibold text-neutral-900 sm:text-2xl">{patient.name}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {toLabel(patient.species)}
        {patient.primaryBreed && `, ${patient.primaryBreed}`}
        {age && `, ${age}`}
        {patient.weightLb && `, ${patient.weightLb} lb`}
        {patient.microchipNumber && `. Microchip ${patient.microchipNumber}`}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {(patient.medicalAlerts || patient.allergyAlerts || patient.behavioralAlerts) && (
        <section className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-sm">
          {patient.medicalAlerts && <p>Medical: {patient.medicalAlerts}</p>}
          {patient.allergyAlerts && <p>Allergies: {patient.allergyAlerts}</p>}
          {patient.behavioralAlerts && <p>Behavioral: {patient.behavioralAlerts}</p>}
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
                  <span className="font-medium text-neutral-900">{toLabel(apt.appointmentType)}</span>
                  <span className="ml-2 text-xs text-neutral-400">{formatDate(apt.scheduledDate)}</span>
                  <span className="ml-2 rounded-md bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
                    {toLabel(apt.status)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/billing/${apt.id}`}
                    className="tap rounded-md border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-700 transition-colors duration-150 hover:bg-neutral-100"
                  >
                    Billing
                  </Link>
                  {(CLINICAL_ROUTES[apt.status] ?? []).map((route) => (
                    <Link
                      key={route.path}
                      href={`/clinical/${apt.id}/${route.path}`}
                      className="tap rounded-md border border-brand-teal-bright px-2 py-1 text-xs font-medium text-brand-teal transition-colors duration-150 hover:bg-brand-slate-tint"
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
                <p className="font-medium text-neutral-900">{toLabel(v.vaccineType)}</p>
                <p className="text-neutral-600">
                  {v.product}, given {formatDate(v.administrationDate)}
                  {v.nextDueDate && `. Next due ${formatDate(v.nextDueDate)}`}
                </p>
                {v.rabiesCertificate && (
                  <Link href={`/rabies-certificate/${v.rabiesCertificate.id}`} className="tap font-medium text-brand-teal hover:underline">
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
                <p className="font-medium text-neutral-900">{m.chipNumber}</p>
                <p className="text-neutral-600">
                  {[m.manufacturer, m.implantedAt && `Implanted ${formatDate(m.implantedAt)}`].filter(Boolean).join(". ")}
                </p>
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
                <span className="font-medium text-neutral-900">{rx.medication.genericName}</span>
                {rx.medication.controlledSubstance && (
                  <span className="ml-2 rounded-md bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                    Controlled substance
                  </span>
                )}
                <p className="text-neutral-600">
                  {rx.dose} {rx.frequency} for {rx.duration}. Prescribed {formatDate(rx.createdAt)}
                </p>
                {rx.isTakeHome && (
                  <Link href={`/rx-label/${rx.id}`} className="tap font-medium text-brand-teal hover:underline">
                    Print label
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900">
            Prior records{" "}
            <span className="font-normal text-neutral-400">
              ({patient.priorRecords.filter((r) => !r.voidedAt).length})
            </span>
          </h2>
          <a href="/api/prior-records/export" className="tap text-xs font-medium text-brand-teal hover:underline">
            Export CSV
          </a>
        </div>
        <p className="mb-4 text-sm text-neutral-500">
          Records from another clinic, such as an existing rabies certificate.
        </p>
        {patient.priorRecords.filter((r) => !r.voidedAt).length === 0 ? (
          <p className="text-sm text-neutral-500">No prior records uploaded.</p>
        ) : (
          <ul className="mb-4 divide-y divide-neutral-100 text-sm">
            {patient.priorRecords
              .filter((r) => !r.voidedAt)
              .map((rec) => (
                <li key={rec.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <a
                      href={`/api/prior-records/${rec.id}/file`}
                      target="_blank"
                      rel="noreferrer"
                      className="tap font-medium text-brand-teal hover:underline"
                    >
                      {rec.fileName}
                    </a>
                    <span className="ml-2 text-xs text-neutral-400">
                      {(rec.fileSizeBytes / 1024).toFixed(0)} KB · uploaded by {rec.uploadedByStaff.name} ·{" "}
                      {formatDate(rec.uploadedAt)}
                    </span>
                    {rec.description && <p className="text-xs text-neutral-500">{rec.description}</p>}
                  </div>
                  <form action={`/api/prior-records/${rec.id}/void`} method="POST" className="flex items-center gap-1">
                    <input type="hidden" name="voidedReason" value="Removed from patient record" />
                    <button
                      type="submit"
                      className="tap rounded-md border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-500 transition-colors duration-150 hover:border-red-300 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </form>
                </li>
              ))}
          </ul>
        )}
        {uploadsAvailable ? (
        <form
          action={`/api/patients/${patient.id}/prior-records`}
          method="POST"
          encType="multipart/form-data"
          className="flex flex-wrap items-end gap-3 border-t border-neutral-100 pt-4"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              File (PDF, JPEG, PNG, or WebP, up to 15 MB)
            </label>
            <input
              type="file"
              name="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              required
              className="text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Description (optional)</label>
            <input
              name="description"
              type="text"
              placeholder="e.g. Rabies certificate from previous clinic"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-brand-pink px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-brand-pink-dark hover:shadow-md"
          >
            Upload
          </button>
        </form>
        ) : (
          <p className="border-t border-neutral-100 pt-4 text-sm text-neutral-600">
            File uploads aren&rsquo;t available in this demo yet.
          </p>
        )}
      </section>

      {patient.complicationFollowUps.length > 0 && (
        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-amber-900">
            Complications and follow-up <span className="font-normal text-amber-600">({patient.complicationFollowUps.length})</span>
          </h2>
          <ul className="divide-y divide-amber-100 text-sm">
            {patient.complicationFollowUps.map((c) => (
              <li key={c.id} className="py-2 text-amber-900">
                <p className="font-medium">{c.complicationType ?? "Complication"}</p>
                <p>
                  {formatDate(c.contactAt)}. {c.severity && `Severity: ${c.severity}. `}
                  {c.closedAt ? "Resolved" : "Open"}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
