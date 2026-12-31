import { redirect } from "next/navigation";
import { toLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { SignaturePad } from "@/components/SignaturePad";

export const dynamic = "force-dynamic";

export default async function CheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { error } = await searchParams;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      scheduledDate: { gte: startOfToday, lt: endOfToday },
      status: "SCHEDULED",
    },
    include: { patient: true, owner: true },
    orderBy: { scheduledDate: "asc" },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Check-in</h1>
      <p className="mt-1 text-sm text-neutral-500">Welcome today&rsquo;s arrivals.</p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {appointments.map((appt) => (
          <details
            key={appt.id}
            className="group rounded-xl border border-neutral-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md"
          >
            <summary className="flex cursor-pointer flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span>
                <span className="font-semibold text-neutral-900">{appt.patient.name}</span>
                <span className="ml-2 text-sm text-neutral-500">
                  ({appt.owner.firstName} {appt.owner.lastName}) — {toLabel(appt.appointmentType)}
                </span>
              </span>
              <span className="w-fit rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 transition-colors duration-150 group-open:bg-brand-slate-tint group-open:text-brand-teal">
                Check in
              </span>
            </summary>
            <form
              action={`/api/appointments/${appt.id}/check-in`}
              method="POST"
              className="space-y-4 border-t border-neutral-200 px-4 py-4 sm:px-6"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Check label="Identity &amp; contact verified" name="identityVerified" />
                <Check label="Consent forms completed" name="consentCompleted" />
                <Check label="Prior records reviewed" name="priorRecordReviewed" />
                <Check label="Existing microchip scanned" name="existingMicrochipScanned" />
              </div>

              <div className="rounded-lg border border-neutral-200 bg-brand-slate-tint/30 p-4">
                <p className="mb-3 text-xs font-semibold text-neutral-500">
                  Intake consent packet
                </p>
                <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <strong>Draft wording, pending legal review.</strong> I authorize Animal Aid
                  Alliance to (1) perform the surgical and anesthesia procedures discussed for my
                  animal, understanding that anesthesia and surgery carry inherent risk; (2)
                  administer vaccinations and implant a microchip as part of this visit; (3)
                  provide emergency treatment at the clinic&rsquo;s discretion if my animal&rsquo;s
                  condition changes and I cannot be reached; and (4) I agree to pay for the
                  services rendered on this visit. One signature below covers all four
                  authorizations.
                </p>
                <div className="mb-3">
                  <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                    Signed by (full name) <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="consentSignedByName"
                    type="text"
                    defaultValue={`${appt.owner.firstName} ${appt.owner.lastName}`}
                    required
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm sm:w-80"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                    Signature <span className="text-red-500">*</span>
                  </label>
                  <SignaturePad name="consentSignatureDataUrl" required />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Measured weight (lb)" name="measuredWeightLb" type="number" step="0.1" />
                <Field label="Existing microchip #" name="existingMicrochipNumber" />
                <Field label="Crate assignment" name="crateAssignment" />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-neutral-800">Payment status</label>
                  <select
                    name="paymentStatus"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
                  >
                    <option value="owes">Owes</option>
                    <option value="paid">Paid</option>
                    <option value="waived">Waived</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                  Current medications / belongings notes
                </label>
                <textarea
                  name="belongingsNotes"
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
              >
                Complete check-in
              </button>
            </form>
          </details>
        ))}
        {appointments.length === 0 && (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-400 shadow-sm">
            No scheduled arrivals waiting to check in today.
          </p>
        )}
      </div>
    </main>
  );
}

function Field({
  label,
  name,
  type = "text",
  step,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type={type}
        step={step}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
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
