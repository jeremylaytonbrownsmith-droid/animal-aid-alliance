import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function NewInventoryItemPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { error } = await searchParams;

  const medications = await prisma.medication.findMany({ where: { active: true }, orderBy: { genericName: "asc" } });

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Add inventory item</h1>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <form action="/api/inventory" method="POST" className="mt-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-neutral-800">
            Catalog medication (optional — links this item to the medication/prescribing catalog)
          </label>
          <select
            name="medicationId"
            defaultValue=""
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
          >
            <option value="">Not a catalog medication — general supply item</option>
            {medications.map((medication) => (
              <option key={medication.id} value={medication.id}>
                {medication.genericName}
                {medication.controlledSubstance && " (controlled)"}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              type="text"
              required
              placeholder="e.g. Buprenorphine 0.3mg/mL vial"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Unit <span className="text-red-500">*</span>
            </label>
            <input
              name="unit"
              type="text"
              required
              placeholder="vial, box, mL…"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Starting quantity on hand</label>
            <input
              name="quantityOnHand"
              type="number"
              min={0}
              step={1}
              defaultValue={0}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Reorder threshold</label>
            <input
              name="reorderThresholdQty"
              type="number"
              min={0}
              step={1}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Cost per unit ($)</label>
            <input
              name="costCentsPerUnit"
              type="text"
              inputMode="decimal"
              placeholder="12.50"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" name="controlledSubstance" />
          This is a controlled substance (ignored if a catalog medication is selected above — its own flag applies)
        </label>

        <button
          type="submit"
          className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
        >
          Add item
        </button>
      </form>
    </main>
  );
}
