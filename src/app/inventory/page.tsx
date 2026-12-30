import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = await prisma.inventoryItem.findMany({
    where: { voidedAt: null },
    orderBy: { name: "asc" },
  });

  const controlled = items.filter((item) => item.controlledSubstance);
  const general = items.filter((item) => !item.controlledSubstance);

  function Row({ item }: { item: (typeof items)[number] }) {
    const lowStock = item.reorderThresholdQty !== null && item.quantityOnHand <= item.reorderThresholdQty;
    return (
      <Link
        key={item.id}
        href={`/inventory/${item.id}`}
        className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-4 py-3 shadow-sm transition-shadow duration-150 hover:shadow-md"
      >
        <div>
          <p className="font-medium text-neutral-900">{item.name}</p>
          <p className="text-xs text-neutral-500">
            {item.quantityOnHand} {item.unit} on hand
            {item.reorderThresholdQty !== null && ` · reorder at ${item.reorderThresholdQty}`}
          </p>
        </div>
        {lowStock && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">Low stock</span>
        )}
      </Link>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Inventory</h1>
        <div className="flex gap-2">
          <a
            href="/api/inventory/export"
            className="rounded-md border border-brand-pink px-4 py-2 text-sm font-semibold text-brand-pink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink/10 active:translate-y-0"
          >
            Export CSV
          </a>
          <Link
            href="/inventory/new"
            className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
          >
            Add item
          </Link>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold text-neutral-900">Controlled substances</h2>
        <p className="mb-3 text-xs text-neutral-400">
          [UNVERIFIED] Recordkeeping conventions for this section haven&rsquo;t been legally confirmed for North
          Carolina — see DECISIONS.md.
        </p>
        {controlled.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-6 text-center text-sm text-neutral-500 shadow-sm">
            No controlled substances in inventory yet.
          </p>
        ) : (
          <div className="space-y-2">
            {controlled.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-semibold text-neutral-900">General inventory</h2>
        {general.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-6 text-center text-sm text-neutral-500 shadow-sm">
            No general inventory items yet.
          </p>
        ) : (
          <div className="space-y-2">
            {general.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
