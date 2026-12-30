import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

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
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-bold text-brand-teal">Check-in</h1>
      <p className="mt-1 text-sm text-neutral-500">Spec section 7 — today&rsquo;s scheduled arrivals.</p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {appointments.map((appt) => (
          <details key={appt.id} className="rounded-xl border border-neutral-200 bg-white shadow-sm">
            <summary className="flex cursor-pointer items-center justify-between px-6 py-4">
              <span>
                <span className="font-semibold text-neutral-900">{appt.patient.name}</span>
                <span className="ml-2 text-sm text-neutral-500">
                  ({appt.owner.firstName} {appt.owner.lastName}) — {appt.appointmentType}
                </span>
              </span>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600">
                Check in
              </span>
            </summary>
            <form
              action={`/api/appointments/${appt.id}/check-in`}
              method="POST"
              className="space-y-4 border-t border-neutral-200 px-6 py-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <Check label="Identity &amp; contact verified" name="identityVerified" />
                <Check label="Consent forms completed" name="consentCompleted" />
                <Check label="Prior records reviewed" name="priorRecordReviewed" />
                <Check label="Existing microchip scanned" name="existingMicrochipScanned" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Measured weight (lb)" name="measuredWeightLb" type="number" />
                <Field label="Existing microchip #" name="existingMicrochipNumber" />
                <Field label="Crate assignment" name="crateAssignment" />
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600">Payment status</label>
                  <select
                    name="paymentStatus"
                    className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="owes">Owes</option>
                    <option value="paid">Paid</option>
                    <option value="waived">Waived</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600">
                  Current medications / belongings notes
                </label>
                <textarea
                  name="belongingsNotes"
                  rows={2}
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-pink-dark"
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

function Field({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-neutral-600">{label}</label>
      <input
        name={name}
        type={type}
        className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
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
