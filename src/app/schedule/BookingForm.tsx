"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateBookingTotalCents, formatCents } from "@/lib/scheduling/pricing";

interface Patient {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
}
interface Location {
  id: string;
  name: string;
}
interface Service {
  id: string;
  name: string;
  priceCents: number;
}
interface Package {
  id: string;
  name: string;
  priceCents: number;
  includes: string[];
}

export function BookingForm({
  patients,
  locations,
  services,
  packages,
  preselectedPatientId,
}: {
  patients: Patient[];
  locations: Location[];
  services: Service[];
  packages: Package[];
  preselectedPatientId?: string;
}) {
  const router = useRouter();
  const [patientId, setPatientId] = useState(preselectedPatientId ?? patients[0]?.id ?? "");
  const [appointmentType, setAppointmentType] = useState("SPAY");
  const [surgeryCategory, setSurgeryCategory] = useState("CANINE_SPAY");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<Set<string>>(new Set());
  const [selectedPackageIds, setSelectedPackageIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [overridePrompted, setOverridePrompted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const totalCents = useMemo(() => {
    const items = [
      ...services.filter((s) => selectedServiceIds.has(s.id)).map((s) => ({ priceCents: s.priceCents })),
      ...packages.filter((p) => selectedPackageIds.has(p.id)).map((p) => ({ priceCents: p.priceCents })),
    ];
    return calculateBookingTotalCents(items);
  }, [services, packages, selectedServiceIds, selectedPackageIds]);

  function toggle(set: Set<string>, setSet: (s: Set<string>) => void, id: string) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSet(next);
  }

  async function submit(overrideCapacity: boolean) {
    setSubmitting(true);
    setError(null);
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) {
      setError("Select a patient");
      setSubmitting(false);
      return;
    }

    const items = [
      ...[...selectedServiceIds].map((id) => ({ kind: "service" as const, id })),
      ...[...selectedPackageIds].map((id) => ({ kind: "package" as const, id })),
    ];

    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: patient.id,
        ownerId: patient.ownerId,
        clinicLocationId: locations[0]?.id,
        appointmentType,
        surgeryCategory: appointmentType === "SPAY" || appointmentType === "NEUTER" ? surgeryCategory : undefined,
        scheduledDate: `${scheduledDate}T${scheduledTime}:00`,
        items,
        overrideCapacity,
      }),
    });

    if (res.status === 409) {
      const data = await res.json();
      setError(data.error);
      setOverridePrompted(true);
      setSubmitting(false);
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: "Something went wrong" }));
      setError(data.error);
      setSubmitting(false);
      return;
    }

    router.push("/");
  }

  return (
    <div className="mt-6 space-y-6">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
          {overridePrompted && (
            <button
              type="button"
              onClick={() => submit(true)}
              className="ml-3 rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
            >
              Book anyway (authorized override)
            </button>
          )}
        </div>
      )}

      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
        <h2 className="mb-4 font-semibold text-neutral-900">Appointment</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Patient</label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.ownerName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Date</label>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Time</label>
            <input
              type="time"
              step={900}
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">Appointment type</label>
            <select
              value={appointmentType}
              onChange={(e) => setAppointmentType(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            >
              <option value="SPAY">Spay</option>
              <option value="NEUTER">Neuter</option>
              <option value="VACCINE">Vaccine</option>
              <option value="MICROCHIP">Microchip</option>
              <option value="RECHECK">Recheck</option>
            </select>
          </div>
          {(appointmentType === "SPAY" || appointmentType === "NEUTER") && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">Surgery category</label>
              <select
                value={surgeryCategory}
                onChange={(e) => setSurgeryCategory(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="CANINE_SPAY">Canine spay</option>
                <option value="CANINE_NEUTER">Canine neuter</option>
                <option value="FELINE_SPAY">Feline spay</option>
                <option value="FELINE_NEUTER">Feline neuter</option>
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
        <h2 className="mb-4 font-semibold text-neutral-900">Services &amp; packages</h2>
        <p className="mb-3 text-xs text-neutral-500">
          Predefine what this patient gets for the day — pick a package or individual services.
        </p>
        <div className="space-y-2">
          {packages.map((pkg) => (
            <label
              key={pkg.id}
              className="flex flex-col gap-1 rounded-md border border-neutral-200 px-3 py-2 text-sm transition-colors duration-150 hover:bg-brand-slate-tint sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedPackageIds.has(pkg.id)}
                  onChange={() => toggle(selectedPackageIds, setSelectedPackageIds, pkg.id)}
                  className="h-4 w-4 rounded border-neutral-300"
                />
                <span>
                  <span className="font-medium">{pkg.name}</span>
                  <span className="block text-xs text-neutral-400">{pkg.includes.join(", ")}</span>
                </span>
              </span>
              <span className="pl-6 font-medium text-neutral-700 sm:pl-0">{formatCents(pkg.priceCents)}</span>
            </label>
          ))}
          {services.map((service) => (
            <label
              key={service.id}
              className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm transition-colors duration-150 hover:bg-brand-slate-tint"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedServiceIds.has(service.id)}
                  onChange={() => toggle(selectedServiceIds, setSelectedServiceIds, service.id)}
                  className="h-4 w-4 rounded border-neutral-300"
                />
                {service.name}
              </span>
              <span className="font-medium text-neutral-700">{formatCents(service.priceCents)}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-3 text-sm font-semibold">
          <span>Total</span>
          <span className="text-brand-pink">{formatCents(totalCents)}</span>
        </div>
      </section>

      <button
        type="button"
        disabled={submitting || !scheduledDate || !scheduledTime}
        onClick={() => submit(false)}
        className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none sm:w-auto"
      >
        {submitting ? "Booking…" : "Book appointment"}
      </button>
    </div>
  );
}
