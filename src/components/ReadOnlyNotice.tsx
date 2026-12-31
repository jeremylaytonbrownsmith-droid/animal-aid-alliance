/** Shown before someone fills in a form their login can't submit. */
export function ReadOnlyNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-lg border border-neutral-200 bg-brand-slate-tint px-4 py-3 text-sm text-neutral-700">
      {children}
    </p>
  );
}
