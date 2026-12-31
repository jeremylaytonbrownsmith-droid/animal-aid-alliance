import { notFound, redirect } from "next/navigation";
import { toLabel } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { canManageControlledSubstances } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = {
  RECEIVED: "Received",
  USED: "Used",
  WASTED: "Wasted",
  ADJUSTED: "Adjusted",
  COUNTED: "Counted",
};

export default async function InventoryItemPage({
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

  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: {
      medication: true,
      transactions: {
        orderBy: { createdAt: "desc" },
        include: { performedByStaff: true, witnessedByStaff: true },
      },
    },
  });
  if (!item) notFound();

  const witnessCandidates = item.controlledSubstance
    ? (await prisma.appUser.findMany({ where: { active: true } })).filter((candidate) =>
        canManageControlledSubstances(candidate.role),
      )
    : [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">{item.name}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {item.quantityOnHand} {item.unit} on hand
        {item.medication && ` · catalog medication: ${item.medication.genericName}`}
        {item.controlledSubstance && " · controlled substance"}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-neutral-900">Record transaction</h2>
        <form action={`/api/inventory/${id}/transactions`} method="POST" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">Type</label>
              <select
                name="type"
                required
                defaultValue="RECEIVED"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="RECEIVED">Received (new stock)</option>
                <option value="USED">Used (on a patient)</option>
                <option value="WASTED">Wasted</option>
                <option value="ADJUSTED">Adjusted (signed correction, e.g. -2)</option>
                <option value="COUNTED">Counted (new total on hand)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                name="quantity"
                type="number"
                step={1}
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              />
            </div>
          </div>

          {item.controlledSubstance && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Witness (required when wasting a controlled substance)
              </label>
              <select
                name="witnessedByStaffId"
                defaultValue=""
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="">No witness</option>
                {witnessCandidates
                  .filter((candidate) => candidate.id !== user.id)
                  .map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Reason or notes</label>
            <input
              name="reason"
              type="text"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-brand-pink-dark hover:shadow-md sm:w-auto"
          >
            Record transaction
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900">History</h2>
          <a href={`/api/inventory/${id}/export`} className="tap text-xs font-medium text-brand-teal hover:underline">
            Export CSV
          </a>
        </div>
        {item.transactions.length === 0 ? (
          <p className="text-sm text-neutral-500">No transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs text-neutral-600">
                <tr>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 text-right font-medium">Change</th>
                  <th className="py-2 pr-6 text-right font-medium">Balance</th>
                  <th className="py-2 pr-4 font-medium">Recorded by</th>
                  <th className="py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-neutral-800">
                {item.transactions.map((tx) => (
                  <tr key={tx.id} className="align-top">
                    <td className="whitespace-nowrap py-2.5 pr-4">{formatDateTime(tx.createdAt)}</td>
                    <td className="py-2.5 pr-4">{TYPE_LABELS[tx.type] ?? toLabel(tx.type)}</td>
                    <td className="py-2.5 pr-4 text-right">
                      {tx.quantity > 0 ? "+" : ""}
                      {tx.quantity}
                    </td>
                    <td className="py-2.5 pr-6 text-right">{tx.quantityOnHandAfter}</td>
                    <td className="py-2.5 pr-4">{tx.performedByStaff.name}</td>
                    <td className="py-2.5 text-neutral-600">
                      {tx.reason}
                      {tx.witnessedByStaff && <span className="block">Witnessed by {tx.witnessedByStaff.name}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
