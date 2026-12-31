import { notFound, redirect } from "next/navigation";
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
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">{item.name}</h1>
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
        <h2 className="mb-4 font-semibold text-neutral-900">Record a transaction</h2>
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
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Reason / notes</label>
            <input
              name="reason"
              type="text"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
          >
            Record transaction
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900">History</h2>
          <a href={`/api/inventory/${id}/export`} className="text-xs font-medium text-brand-teal hover:underline">
            Export CSV
          </a>
        </div>
        {item.transactions.length === 0 ? (
          <p className="text-sm text-neutral-500">No transactions recorded yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {item.transactions.map((tx) => (
              <li key={tx.id} className="py-2">
                <p className="text-neutral-700">
                  {TYPE_LABELS[tx.type] ?? tx.type} {tx.quantity > 0 ? "+" : ""}
                  {tx.quantity} &middot; balance after: {tx.quantityOnHandAfter} &middot; {tx.performedByStaff.name} &middot;{" "}
                  {new Date(tx.createdAt).toLocaleString()}
                </p>
                {tx.witnessedByStaff && (
                  <p className="text-xs text-neutral-400">Witnessed by {tx.witnessedByStaff.name}</p>
                )}
                {tx.reason && <p className="text-xs text-neutral-400">{tx.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
