import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function IntakeQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { error } = await searchParams;

  const [pending, reviewed] = await Promise.all([
    prisma.onlineRegistrationSubmission.findMany({
      where: { status: "PENDING_REVIEW" },
      orderBy: { createdAt: "asc" },
    }),
    prisma.onlineRegistrationSubmission.findMany({
      where: { status: { not: "PENDING_REVIEW" } },
      orderBy: { reviewedAt: "desc" },
      take: 20,
      include: { reviewedByStaff: true, createdOwner: true, createdPatient: true },
    }),
  ]);

  const configured = Boolean(process.env.JOTFORM_WEBHOOK_TOKEN);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Intake queue</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Online registrations waiting for staff to review.
          </p>
        </div>
        <a
          href="/api/intake-queue/export"
          className="rounded-md bg-brand-pink px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
        >
          Export CSV
        </a>
      </div>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {!configured && (
        <p className="mt-4 rounded-md border border-neutral-200 bg-brand-slate-tint px-3 py-2 text-xs text-neutral-600">
          The online registration form isn&rsquo;t connected yet. Once it is, new sign-ups will appear here.
        </p>
      )}

      <section className="mt-6 space-y-4">
        {pending.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-sm text-neutral-500 shadow-sm">
            Nothing waiting for review.
          </p>
        ) : (
          pending.map((submission) => (
            <div key={submission.id} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-neutral-400">
                  {submission.source.toLowerCase() === "jotform" ? "Online form" : submission.source} &middot; submitted {submission.createdAt.toLocaleString()}
                </p>
                {Array.isArray(submission.unmappedFieldKeys) && submission.unmappedFieldKeys.length > 0 && (
                  <p className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                    {submission.unmappedFieldKeys.length === 1 ? "1 answer" : `${submission.unmappedFieldKeys.length} answers`}{" "}
                    not matched to a field. See the original submission below.
                  </p>
                )}
              </div>

              <form action={`/api/intake-queue/${submission.id}/approve`} method="POST" className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Owner first name" name="ownerFirstName" defaultValue={submission.parsedOwnerFirstName} required />
                  <Field label="Owner last name" name="ownerLastName" defaultValue={submission.parsedOwnerLastName} required />
                  <Field label="Email" name="email" type="email" defaultValue={submission.parsedEmail} />
                  <Field label="Phone" name="phone" type="tel" defaultValue={submission.parsedPhone} />
                  <Field label="Pet name" name="patientName" defaultValue={submission.parsedPatientName} required />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                      Species <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="species"
                      required
                      defaultValue={normalizeSpecies(submission.parsedSpecies)}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
                    >
                      <option value="CANINE">Canine</option>
                      <option value="FELINE">Feline</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <Field label="Microchip number" name="microchipNumber" defaultValue={submission.parsedMicrochipNumber} />
                </div>
                <p className="text-xs text-neutral-500">
                  Approving creates the owner and patient records. It does not sign a consent form. The
                  owner still signs that in person at check-in.
                </p>
                <button
                  type="submit"
                  className="rounded-md bg-brand-teal px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-teal-bright hover:shadow-md active:translate-y-0"
                >
                  Approve &amp; create record
                </button>
              </form>

              <form action={`/api/intake-queue/${submission.id}/reject`} method="POST" className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  name="reason"
                  placeholder="Reason (optional), such as a duplicate"
                  className="min-w-[200px] flex-1 rounded-md border border-neutral-300 px-3 py-1.5 text-xs transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition-colors duration-150 hover:bg-neutral-50"
                >
                  Reject
                </button>
              </form>

              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-medium text-neutral-400 hover:text-neutral-600">
                  Original submission
                </summary>
                <pre className="mt-2 overflow-x-auto rounded-md bg-neutral-50 p-3 text-[11px] text-neutral-600">
                  {JSON.stringify(submission.rawPayload, null, 2)}
                </pre>
              </details>
            </div>
          ))
        )}
      </section>

      {reviewed.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-neutral-700">Recently reviewed</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                <tr>
                  <th className="px-4 py-2 sm:px-6">Patient</th>
                  <th className="px-4 py-2 sm:px-6">Status</th>
                  <th className="px-4 py-2 sm:px-6">Reviewed by</th>
                  <th className="px-4 py-2 sm:px-6">Reviewed at</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {reviewed.map((submission) => (
                  <tr key={submission.id}>
                    <td className="px-4 py-2 sm:px-6">
                      {submission.createdPatient?.name ?? submission.parsedPatientName ?? "—"}
                    </td>
                    <td className="px-4 py-2 sm:px-6">
                      {submission.status === "APPROVED" ? (
                        <span className="text-brand-teal">Approved</span>
                      ) : (
                        <span className="text-neutral-400">Rejected{submission.rejectionReason ? ` — ${submission.rejectionReason}` : ""}</span>
                      )}
                    </td>
                    <td className="px-4 py-2 sm:px-6">{submission.reviewedByStaff?.name ?? "—"}</td>
                    <td className="px-4 py-2 sm:px-6">{submission.reviewedAt?.toLocaleString() ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

function normalizeSpecies(value: string | null): string {
  const upper = (value ?? "").toUpperCase();
  return upper === "CANINE" || upper === "FELINE" ? upper : "OTHER";
}

function Field({
  label,
  name,
  type = "text",
  required,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | null;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue ?? ""}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
