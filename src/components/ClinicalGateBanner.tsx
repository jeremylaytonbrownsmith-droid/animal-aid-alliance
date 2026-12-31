export function ClinicalGateBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span aria-hidden className="text-lg leading-none">
        ⚠️
      </span>
      <p>
        <strong>Not cleared for real patients yet.</strong> A licensed veterinarian needs to review
        this form before it&rsquo;s used on a real animal.
      </p>
    </div>
  );
}
