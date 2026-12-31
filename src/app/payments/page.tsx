import Link from "next/link";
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

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function PaymentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { collectedByStaff: true, appointment: { include: { patient: true, owner: true } } },
  });

  const totalCollected = payments.filter((p) => !p.voidedAt).reduce((sum, p) => sum + p.amountCents, 0);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Payments</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {formatCents(totalCollected)} collected across the 200 most recent payments, not counting voided ones.
          </p>
        </div>
        <a
          href="/api/payments/export"
          className="rounded-md bg-brand-pink px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
        >
          Export CSV
        </a>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        {payments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-neutral-500">No payments recorded yet.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs text-neutral-500">
              <tr>
                <th className="px-4 py-2 sm:px-6">Patient</th>
                <th className="px-4 py-2 sm:px-6">Amount</th>
                <th className="px-4 py-2 sm:px-6">Method</th>
                <th className="px-4 py-2 sm:px-6">Collected by</th>
                <th className="px-4 py-2 sm:px-6">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {payments.map((payment) => (
                <tr key={payment.id} className={payment.voidedAt ? "text-neutral-400 line-through" : ""}>
                  <td className="px-4 py-2 sm:px-6">
                    <Link href={`/billing/${payment.appointmentId}`} className="font-medium text-neutral-900 hover:text-brand-teal hover:underline">
                      {payment.appointment.patient.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 sm:px-6">{formatCents(payment.amountCents)}</td>
                  <td className="px-4 py-2 sm:px-6">{METHOD_LABELS[payment.method] ?? payment.method}</td>
                  <td className="px-4 py-2 sm:px-6">{payment.collectedByStaff.name}</td>
                  <td className="px-4 py-2 sm:px-6">{new Date(payment.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
