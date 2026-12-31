"use client";

import { useEffect, useState } from "react";
import { toLabel } from "@/lib/labels";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAllowedNextStatuses, type AppointmentStatus } from "@/lib/scheduling/status-transitions";

// Which clinical record form applies while an appointment sits in a
// given stage — surfaced on the board so staff don't have to guess the
// URL. Filled in as each Stage 4 workflow is built.
const CLINICAL_ROUTES: Partial<Record<AppointmentStatus, { path: string; label: string }[]>> = {
  PRE_OP: [{ path: "exam", label: "Exam" }],
  ANESTHESIA: [{ path: "anesthesia", label: "Anesthesia" }],
  SURGERY: [{ path: "surgery", label: "Surgery" }],
  VACCINATION_MICROCHIP: [{ path: "vaccination", label: "Vaccines" }],
  RECOVERY: [
    { path: "recovery", label: "Recovery" },
    { path: "prescriptions", label: "Rx" },
  ],
  READY_FOR_DISCHARGE: [{ path: "discharge", label: "Discharge" }],
};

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

const LABELS: Record<string, string> = {
  CHECKED_IN: "Checked in",
  PRE_OP: "Pre-op",
  ANESTHESIA: "Anesthesia",
  SURGERY: "Surgery",
  VACCINATION_MICROCHIP: "Vaccination/microchip",
  RECOVERY: "Recovery",
  READY_FOR_DISCHARGE: "Ready for discharge",
  DISCHARGED: "Discharged",
  MEDICAL_HOLD: "Medical hold",
  CANCELLED: "Cancelled",
};

/** "Canine spay", or "Canine, vaccine" when the procedure doesn't name the species. */
function procedureLabel(species: string, procedure: string) {
  return procedure.startsWith(species) ? toLabel(procedure) : `${toLabel(species)}, ${toLabel(procedure).toLowerCase()}`;
}

export function BoardRow({
  appointmentId,
  patientName,
  species,
  procedure,
  veterinarianName,
  crate,
  status,
  statusChangedAt,
}: {
  appointmentId: string;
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
    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="flex items-center gap-4">
        <div>
          <p className="font-semibold text-neutral-900">{patientName}</p>
          <p className="text-xs text-neutral-500">
            {procedureLabel(species, procedure)}
            {veterinarianName && ` · ${veterinarianName}`}
            {crate && ` · Crate ${crate}`}
          </p>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:flex-nowrap">
        <span className="text-xs text-neutral-400">{minutesInStage} min</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status] ?? "bg-neutral-100 text-neutral-600"}`}>
          {LABELS[status] ?? status}
        </span>
        <Link
          href={`/billing/${appointmentId}`}
          className="rounded-md border border-brand-pink px-2 py-1 text-xs font-medium text-brand-pink transition-colors duration-150 hover:bg-brand-pink/10"
        >
          Billing
        </Link>
        <Link
          href={`/cage-card/${appointmentId}`}
          className="rounded-md border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-600 transition-colors duration-150 hover:bg-neutral-100"
        >
          Cage card
        </Link>
        {(CLINICAL_ROUTES[status] ?? []).map((route) => (
          <Link
            key={route.path}
            href={`/clinical/${appointmentId}/${route.path}`}
            className="rounded-md border border-brand-teal-bright px-2 py-1 text-xs font-medium text-brand-teal transition-colors duration-150 hover:bg-brand-slate-tint"
          >
            {route.label}
          </Link>
        ))}
        <select
          disabled={pending || nextOptions.length === 0}
          onChange={(e) => e.target.value && advance(e.target.value as AppointmentStatus)}
          defaultValue=""
          className="rounded-md border border-neutral-300 px-2 py-1 text-xs transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none disabled:opacity-40"
        >
          <option value="" disabled>
            Move to…
          </option>
          {nextOptions.map((option) => (
            <option key={option} value={option}>
              {LABELS[option] ?? option}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
