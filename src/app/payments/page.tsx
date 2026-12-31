import Link from "next/link";
import { totalPayments } from "@/lib/billing/collected";
import { formatCents, formatDate, formatTime } from "@/lib/format";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  CARD: "Card",
  CHECK: "Check",
  WAIVED: "Waived",
  OTHER: "Other",
};

export default async function PaymentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { collectedByStaff: true, appointment: { include: { patient: true, owner: true } } },
  });

  const { collectedCents, waivedCents } = totalPayments(payments);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">Payments</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {formatCents(collectedCents)} collected and {formatCents(waivedCents)} waived in the 200 most recent entries,
            excluding voided payments.
          </p>
        </div>
        <a
          href="/api/payments/export"
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors duration-150 hover:bg-neutral-100"
        >
          Export CSV
        </a>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        {payments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-neutral-500">No payments recorded yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs text-neutral-500">
              <tr>
                <th className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">Patient</th>
                <th className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">Amount</th>
                <th className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">Method</th>
                <th className="hidden px-3 py-2 sm:table-cell lg:px-6">Collected by</th>
                <th className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {payments.map((payment) => (
                <tr key={payment.id} className={payment.voidedAt ? "text-neutral-400 line-through" : ""}>
                  <td className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">
                    <Link href={`/billing/${payment.appointmentId}`} className="tap font-medium text-neutral-900 hover:text-brand-teal hover:underline">
                      {payment.appointment.patient.name}
                    </Link>
                  </td>
                  <td className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">{formatCents(payment.amountCents)}</td>
                  <td className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">{METHOD_LABELS[payment.method] ?? payment.method}</td>
                  <td className="hidden px-3 py-2 sm:table-cell lg:px-6">{payment.collectedByStaff.name}</td>
                  <td className="px-2 py-2 first:pl-4 sm:px-3 lg:px-6">
                    <span className="whitespace-nowrap">{formatDate(payment.createdAt)},</span>{" "}
                    <span className="whitespace-nowrap">{formatTime(payment.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
