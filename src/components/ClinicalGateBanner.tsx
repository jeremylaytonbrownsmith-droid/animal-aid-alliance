export function ClinicalGateBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span aria-hidden className="text-lg leading-none">
        ⚠️
      </span>
      <p>
        <strong>Not cleared for real patients yet.</strong> This workflow is built and tested with synthetic
        data only. Per CLAUDE.md hard rule 6, it goes live on a real animal only after a licensed
        veterinarian (Dr. Daube or Dr. Boggs) reviews it.
      </p>
    </div>
  );
}
