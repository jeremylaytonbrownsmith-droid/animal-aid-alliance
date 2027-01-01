import { toLabel } from "@/lib/labels";

/** One color per meaning. Pink matches the dashboard's "In surgery" box.
 * Amber is kept for things that need attention, such as low stock. */
const STYLES: Record<string, string> = {
  CHECKED_IN: "bg-brand-slate-tint text-brand-teal",
  PRE_OP: "bg-violet-100 text-violet-800",
  ANESTHESIA: "bg-pink-100 text-pink-800",
  SURGERY: "bg-pink-100 text-pink-800",
  VACCINATION_MICROCHIP: "bg-violet-100 text-violet-800",
  RECOVERY: "bg-blue-100 text-blue-700",
  READY_FOR_DISCHARGE: "bg-emerald-100 text-emerald-800",
  DISCHARGED: "bg-emerald-100 text-emerald-800",
  MEDICAL_HOLD: "bg-red-100 text-red-700",
  CANCELLED: "bg-neutral-100 text-neutral-400",
  NO_SHOW: "bg-neutral-100 text-neutral-400",
};

/** The colored label showing where a patient is in the visit. */
export function StatusLabel({ status }: { status: string }) {
  return (
    <span
      className={`inline-block shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${STYLES[status] ?? "bg-neutral-100 text-neutral-600"}`}
    >
      {toLabel(status)}
    </span>
  );
}
