"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMinutes, toLabel } from "@/lib/labels";
import { CLINICAL_ROUTES } from "@/lib/scheduling/clinical-routes";
import { BOARD_COLUMNS } from "./board-columns";
import { getAllowedNextStatuses, type AppointmentStatus } from "@/lib/scheduling/status-transitions";

const STATUS_STYLES: Record<string, string> = {
  CHECKED_IN: "bg-brand-slate-tint text-brand-teal",
  PRE_OP: "bg-amber-100 text-amber-700",
  ANESTHESIA: "bg-amber-100 text-amber-700",
  SURGERY: "bg-amber-100 text-amber-700",
  VACCINATION_MICROCHIP: "bg-amber-100 text-amber-700",
  RECOVERY: "bg-blue-100 text-blue-700",
  READY_FOR_DISCHARGE: "bg-emerald-100 text-emerald-700",
  MEDICAL_HOLD: "bg-red-100 text-red-700",
};

/** "Canine spay", or "Canine, vaccine" when the procedure doesn't name the species. */
function procedureLabel(species: string, procedure: string) {
  return procedure.startsWith(species) ? toLabel(procedure) : `${toLabel(species)}, ${toLabel(procedure).toLowerCase()}`;
}

/** Names the value on small screens. On wide ones the heading row does that,
 * so it stays only for screen readers. */
function FieldName({ children }: { children: string }) {
  return <span className="mr-2 text-neutral-500 xl:sr-only">{children}</span>;
}

export function BoardRow({
  appointmentId,
  patientId,
  patientName,
  species,
  procedure,
  veterinarianName,
  crate,
  status,
  statusChangedAt,
}: {
  appointmentId: string;
  patientId: string;
  patientName: string;
  species: string;
  procedure: string;
  veterinarianName: string | null;
  crate: string | null;
  status: AppointmentStatus;
  statusChangedAt: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const nextOptions = getAllowedNextStatuses(status);
  const records = CLINICAL_ROUTES[status] ?? [];

  // Date.now() is impure and can't be called during render — compute the
  // elapsed time in an effect instead, refreshed every 30s so the board
  // still reads as "real-time" without re-rendering on every tick.
  const [minutesInStage, setMinutesInStage] = useState(0);
  useEffect(() => {
    function tick() {
      setMinutesInStage(Math.round((Date.now() - new Date(statusChangedAt).getTime()) / 60000));
    }
    tick();
    const interval = setInterval(tick, 30_000);
    return () => clearInterval(interval);
  }, [statusChangedAt]);

  async function advance(nextStatus: AppointmentStatus) {
    setPending(true);
    await fetch(`/api/appointments/${appointmentId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    router.refresh();
    setPending(false);
  }

  return (
    <li className={`flex flex-col gap-3 px-4 py-4 text-sm sm:px-6 md:grid md:grid-cols-2 md:items-center md:gap-x-6 lg:grid-cols-3 ${BOARD_COLUMNS}`}>
      <div className="min-w-0">
        <Link
          href={`/patients/${patientId}`}
          className="tap text-base font-semibold text-neutral-900 underline-offset-2 hover:text-brand-teal hover:underline"
        >
          {patientName}
        </Link>
        <p className="text-neutral-600">{procedureLabel(species, procedure)}</p>
      </div>
      <div className="min-w-0 text-neutral-800">
        <p>
          <FieldName>Veterinarian</FieldName>
          {veterinarianName ?? "Not assigned"}
        </p>
        <p className="text-neutral-600">{crate ? `Crate ${crate}` : "No crate assigned"}</p>
      </div>
      <div>
        <FieldName>Current step</FieldName>
        <span
          className={`inline-block whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${STATUS_STYLES[status] ?? "bg-neutral-100 text-neutral-600"}`}
        >
          {toLabel(status)}
        </span>
      </div>
      <div className="tabular-nums text-neutral-800">
        <FieldName>Time at step</FieldName>
        {formatMinutes(minutesInStage)}
      </div>
      <div>
        {records.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-2">
            {records.map((route) => (
              <Link
                key={route.path}
                href={`/clinical/${appointmentId}/${route.path}`}
                className="tap whitespace-nowrap rounded-md border border-brand-teal px-2 py-1 text-xs font-semibold text-brand-teal transition-colors duration-150 hover:bg-brand-slate-tint"
              >
                {route.label}
              </Link>
            ))}
          </div>
        )}
        <div className="flex gap-4 text-xs font-medium text-brand-teal">
          <Link href={`/billing/${appointmentId}`} className="tap underline-offset-2 hover:underline">
            Billing
          </Link>
          <Link href={`/cage-card/${appointmentId}`} className="tap underline-offset-2 hover:underline">
            Cage card
          </Link>
        </div>
      </div>
      <select
        aria-label={`Move ${patientName} to`}
        disabled={pending || nextOptions.length === 0}
        onChange={(e) => e.target.value && advance(e.target.value as AppointmentStatus)}
        defaultValue=""
        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-sm text-neutral-800 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 disabled:opacity-40 sm:w-56 md:w-full"
      >
        <option value="" disabled>
          Move patient to…
        </option>
        {nextOptions.map((option) => (
          <option key={option} value={option}>
            {toLabel(option)}
          </option>
        ))}
      </select>
    </li>
  );
}
