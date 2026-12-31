"use client";

import Link from "next/link";
import type { PeriodKey } from "@/lib/reporting/period";

const OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: "this-month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "this-quarter", label: "This quarter" },
  { key: "ytd", label: "Year to date" },
];

export function PeriodPicker({ active }: { active: PeriodKey }) {
  return (
    <div className="flex flex-wrap gap-2">
      {OPTIONS.map((opt) => (
        <Link
          key={opt.key}
          href={`/reports/board?period=${opt.key}`}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
            active === opt.key
              ? "border-brand-teal bg-brand-teal text-white"
              : "border-neutral-300 text-neutral-600 hover:bg-brand-slate-tint"
          }`}
        >
          {opt.label}
        </Link>
      ))}
    </div>
  );
}
