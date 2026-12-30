"use client";

import { useRouter } from "next/navigation";

export function ReportDatePicker({ date }: { date: string }) {
  const router = useRouter();

  return (
    <input
      type="date"
      defaultValue={date}
      onChange={(e) => router.push(`/reports?date=${e.target.value}`)}
      className="rounded-md border border-neutral-300 px-3 py-2 text-sm transition-colors duration-150 focus:border-brand-teal-bright focus:outline-none"
    />
  );
}
