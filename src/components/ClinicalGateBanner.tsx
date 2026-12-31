import { Icon } from "@/components/icons";

export function ClinicalGateBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        <strong>Not yet approved for patient care.</strong> A licensed veterinarian must review
        this form before use.
      </p>
    </div>
  );
}
