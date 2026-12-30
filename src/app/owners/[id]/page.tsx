import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function OwnerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const owner = await prisma.owner.findUnique({
    where: { id },
    include: {
      patients: { where: { voidedAt: null }, orderBy: { name: "asc" } },
      appointments: { orderBy: { scheduledDate: "desc" }, take: 20, include: { patient: true } },
      consentForms: { orderBy: { signedAt: "desc" } },
    },
  });
  if (!owner || owner.voidedAt) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">
        {owner.firstName} {owner.lastName}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {owner.primaryPhone ?? "No phone on file"}
        {owner.email && ` · ${owner.email}`}
      </p>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Contact &amp; address</h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Address</dt>
            <dd className="text-neutral-800">
              {owner.street ? `${owner.street}, ${owner.city ?? ""} ${owner.state ?? ""} ${owner.zip ?? ""}`.trim() : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Secondary phone</dt>
            <dd className="text-neutral-800">{owner.secondaryPhone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Emergency contact</dt>
            <dd className="text-neutral-800">
              {owner.emergencyContactName ? `${owner.emergencyContactName} · ${owner.emergencyContactPhone ?? "—"}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Communication consent</dt>
            <dd className="text-neutral-800">{owner.communicationConsent ? "Yes" : "No"}</dd>
          </div>
        </dl>
        {owner.notes && <p className="mt-4 text-sm text-neutral-600">{owner.notes}</p>}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Patients</h2>
        {owner.patients.length === 0 ? (
          <p className="text-sm text-neutral-500">No patients on file for this owner.</p>
        ) : (
          <div className="space-y-2">
            {owner.patients.map((patient) => (
              <Link
                key={patient.id}
                href={`/patients/${patient.id}`}
                className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3 text-sm transition-colors duration-150 hover:bg-brand-slate-tint/40"
              >
                <span className="font-medium text-neutral-900">{patient.name}</span>
                <span className="text-xs text-neutral-500">
                  {patient.species.toLowerCase()}
                  {patient.primaryBreed && ` · ${patient.primaryBreed}`}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Signed consent forms</h2>
        {owner.consentForms.length === 0 ? (
          <p className="text-sm text-neutral-500">No consent forms on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {owner.consentForms.map((form) => (
              <li key={form.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <span className="text-neutral-700">
                  {form.formType.replaceAll("_", " ").toLowerCase()} &middot; signed by {form.signedByName} &middot;{" "}
                  {new Date(form.signedAt).toLocaleDateString()}
                </span>
                {form.documentUrl.startsWith("data:image/") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.documentUrl} alt={`Signature of ${form.signedByName}`} className="h-8 border border-neutral-200 bg-white" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Recent appointments</h2>
        {owner.appointments.length === 0 ? (
          <p className="text-sm text-neutral-500">No appointments on file.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {owner.appointments.map((apt) => (
              <li key={apt.id} className="flex items-center justify-between py-2">
                <span className="text-neutral-700">
                  {apt.patient.name} &middot; {apt.appointmentType.toLowerCase()} &middot;{" "}
                  {new Date(apt.scheduledDate).toLocaleDateString()}
                </span>
                <span className="text-xs text-neutral-400">{apt.status.replaceAll("_", " ")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
