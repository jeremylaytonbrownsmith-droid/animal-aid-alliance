import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { SignaturePad } from "@/components/SignaturePad";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { error } = await searchParams;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">New registration</h1>
      <p className="mt-1 text-sm text-neutral-500">Enter the owner and patient information.</p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form action="/api/registrations" method="POST" className="mt-6 space-y-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
          <h2 className="mb-4 font-semibold text-neutral-900">Owner</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="First name" name="firstName" required />
            <Field label="Last name" name="lastName" required />
            <Field label="Primary phone" name="primaryPhone" type="tel" />
            <Field label="Email" name="email" type="email" />
            <Field label="Street" name="street" className="sm:col-span-2 lg:col-span-3" />
            <Field label="City" name="city" />
            <Field label="State" name="state" />
            <Field label="ZIP" name="zip" />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" name="communicationConsent" className="h-4 w-4 rounded border-neutral-300" />
            Owner consents to be contacted by phone/email/text
          </label>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
          <h2 className="mb-4 font-semibold text-neutral-900">Patient</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Pet name" name="patientName" required />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Species <span className="text-red-500">*</span>
              </label>
              <select
                name="species"
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="CANINE">Canine</option>
                <option value="FELINE">Feline</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <Field label="Breed" name="primaryBreed" />
            <Field label="Color" name="color" />
            <Field label="Sex" name="sex" />
            <Field label="Weight (lb)" name="weightLb" type="number" step="0.1" />
            <Field label="Microchip number" name="microchipNumber" className="sm:col-span-2 lg:col-span-1" />
          </div>
          <div className="mt-4">
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Known medical / allergy / behavioral history
            </label>
            <textarea
              name="knownMedicalHistory"
              rows={2}
              placeholder="Leave blank if none known"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
          <h2 className="mb-2 font-semibold text-neutral-900">Financial assistance</h2>
          <p className="mb-3 text-sm text-neutral-500">
            Optional. Animal Aid Alliance may offer reduced-fee or waived services for qualifying
            households.
          </p>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              name="requestFinancialAssistance"
              className="h-4 w-4 rounded border-neutral-300"
            />
            I would like to be considered for financial assistance
          </label>
          <div className="mt-3">
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Notes about your household (optional)
            </label>
            <textarea
              name="financialAssistanceNotes"
              rows={2}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
            />
          </div>
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This only records a request to be considered. Staff must follow up manually; no automatic
            eligibility determination is made here.
          </p>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:p-6 hover:shadow-md">
          <h2 className="mb-2 font-semibold text-neutral-900">Owner acknowledgment &amp; consent</h2>
          <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <strong>Draft wording, pending legal review.</strong> I acknowledge that Animal Aid
            Alliance has explained the services requested, that veterinary care carries inherent
            risk, and I authorize the clinic to provide the care selected for my animal. I confirm
            that the medical/allergy/behavioral history provided above (or lack thereof) is
            accurate and complete to the best of my knowledge.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Signed by (full name)" name="signedByName" required />
          </div>
          <div className="mt-4">
            <label className="mb-1.5 block text-sm font-medium text-neutral-800">
              Signature <span className="text-red-500">*</span>
            </label>
            <SignaturePad name="signatureDataUrl" required />
          </div>
        </section>

        <button
          type="submit"
          className="w-full rounded-md bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:w-auto"
        >
          Save and continue to scheduling
        </button>
      </form>
    </main>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  className,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  className?: string;
  step?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        step={step}
        required={required}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
