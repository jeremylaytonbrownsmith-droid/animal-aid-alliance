"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 print:hidden"
    >
      {label}
    </button>
  );
}
