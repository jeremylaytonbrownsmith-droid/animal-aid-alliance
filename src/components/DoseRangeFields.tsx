"use client";

import { useState } from "react";
import { DRUG_REFERENCE, checkDoseRange, findDrugReference } from "@/lib/anesthesia/drug-reference";

export function DoseRangeFields() {
  const [medicationName, setMedicationName] = useState("");
  const [dosePerKgMg, setDosePerKgMg] = useState("");

  const reference = findDrugReference(medicationName);
  const dose = Number(dosePerKgMg);
  const status = dosePerKgMg !== "" && !Number.isNaN(dose) ? checkDoseRange(dose, reference) : "unknown";

  return (
    <>
      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Medication <span className="text-red-500">*</span>
        </label>
        <input
          name="medicationName"
          type="text"
          required
          list="drug-reference-list"
          value={medicationName}
          onChange={(e) => setMedicationName(e.target.value)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none"
        />
        <datalist id="drug-reference-list">
          {DRUG_REFERENCE.map((d) => (
            <option key={d.name} value={d.name} />
          ))}
        </datalist>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Dose (mg/kg) <span className="text-red-500">*</span>
        </label>
        <input
          name="dosePerKgMg"
          type="number"
          step="0.001"
          required
          value={dosePerKgMg}
          onChange={(e) => setDosePerKgMg(e.target.value)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none"
        />
        {reference && (
          <p className="mt-1 text-xs text-neutral-400">
            Reference: {reference.minDosePerKgMg}–{reference.maxDosePerKgMg} mg/kg (standard published range, not
            confirmed by this clinic&rsquo;s vets)
          </p>
        )}
        {status === "below" && (
          <p className="mt-1 text-xs font-semibold text-amber-700">
            Below the reference range for {medicationName}.
          </p>
        )}
        {status === "above" && (
          <p className="mt-1 text-xs font-semibold text-red-700">
            Above the reference range for {medicationName} — double check before administering.
          </p>
        )}
      </div>
    </>
  );
}
