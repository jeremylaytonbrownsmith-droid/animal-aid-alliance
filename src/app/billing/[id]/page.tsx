import { notFound, redirect } from "next/navigation";
import { formatCents, formatDateTime } from "@/lib/format";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";
import { canManageFinance } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateAppointmentBalance } from "@/lib/billing/appointment-balance";

export const dynamic = "force-dynamic";

const METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  CARD: "Card",
  CHECK: "Check",
  WAIVED: "Waived",
  OTHER: "Other",
};

export default async function BillingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const managesFinance = canManageFinance(user.role);
  const { error } = await searchParams;

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: true,
      owner: true,
      appointmentServices: { include: { service: true, servicePackage: true } },
      payments: { orderBy: { createdAt: "asc" }, include: { collectedByStaff: true } },
    },
  });
  if (!appointment) notFound();

  const balance = calculateAppointmentBalance(
    appointment.appointmentServices.map((line) => ({ priceCentsAtBooking: line.priceCentsAtBooking })),
    appointment.payments.map((payment) => ({ amountCents: payment.amountCents, voidedAt: payment.voidedAt })),
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">Billing: {appointment.patient.name}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Charges</h2>
        {appointment.appointmentServices.length === 0 ? (
          <p className="text-sm text-neutral-500">No services or packages charged on this visit yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {appointment.appointmentServices.map((line) => (
              <li key={line.id} className="flex items-center justify-between py-2">
                <span className="text-neutral-700">{line.service?.name ?? line.servicePackage?.name ?? "Service"}</span>
                <span className="font-medium text-neutral-900">{formatCents(line.priceCentsAtBooking)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-neutral-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-neutral-500">Charged</p>
            <p className="font-semibold text-neutral-900">{formatCents(balance.chargedCents)}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">Paid</p>
            <p className="font-semibold text-neutral-900">{formatCents(balance.paidCents)}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">{balance.balanceCents < 0 ? "Credit" : "Balance due"}</p>
            <p className={`font-semibold ${balance.balanceCents > 0 ? "text-neutral-900" : "text-emerald-700"}`}>
              {formatCents(Math.abs(balance.balanceCents))}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Payments</h2>
        {appointment.payments.length === 0 ? (
          <p className="text-sm text-neutral-500">No payments recorded yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {appointment.payments.map((payment) => (
              <li key={payment.id} className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className={payment.voidedAt ? "text-neutral-500 line-through" : "font-medium text-neutral-900"}>
                    {formatCents(payment.amountCents)} {(METHOD_LABELS[payment.method] ?? payment.method).toLowerCase()}
                  </p>
                  <p className="text-neutral-600">
                    {formatDateTime(payment.createdAt)}, recorded by {payment.collectedByStaff.name}
                  </p>
                  {payment.voidedAt && <p className="text-neutral-600">Voided: {payment.voidedReason}</p>}
                </div>
                {!payment.voidedAt && managesFinance && (
                  <form action={`/api/payments/${payment.id}/void`} method="POST" className="flex shrink-0 items-center gap-2">
                    <input
                      name="reason"
                      type="text"
                      required
                      placeholder="Reason for voiding"
                      className="tap min-w-0 flex-1 rounded-md border border-neutral-300 px-2 py-1 text-xs transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="tap rounded-md border border-red-200 px-3 py-1 text-xs font-medium text-red-600 transition-colors duration-150 hover:bg-red-50"
                    >
                      Void
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {managesFinance ? (
        <form action={`/api/appointments/${id}/payments`} method="POST" className="mt-4 flex flex-wrap items-end gap-3 border-t border-neutral-100 pt-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Amount ($)</label>
            <input
              name="amount"
              type="text"
              inputMode="decimal"
              required
              placeholder="45.00"
              className="w-28 rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Method</label>
            <select
              name="method"
              required
              defaultValue="CASH"
              className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="CHECK">Check</option>
              <option value="WAIVED">Waived</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-md bg-brand-pink px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-brand-pink-dark hover:shadow-md"
          >
            Record payment
          </button>
        </form>
        ) : (
          <ReadOnlyNotice>You can view this bill, but only a staff login with billing access can record payments.</ReadOnlyNotice>
        )}
        <p className="mt-3 text-xs text-neutral-400">
          Card payments are recorded here but not charged. Card processing isn&rsquo;t connected yet.
        </p>
      </section>
    </main>
  );
}
