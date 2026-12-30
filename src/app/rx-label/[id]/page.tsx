import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

// Spec section 14's take-home medication requirement. Layout mirrors the
// illustrative label Julie shared — patient/owner/Rx# up top, medication
// and directions in the body, prescriber and clinic contact at the
// bottom, plus the standard "for veterinary use only" safety line.
export default async function RxLabelPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const prescription = await prisma.prescription.findUnique({
    where: { id },
    include: {
      patient: true,
      medication: true,
      prescribingVeterinarian: true,
      appointment: { include: { owner: true, clinicLocation: true } },
    },
  });
  if (!prescription) notFound();

  const { patient, medication, prescribingVeterinarian, appointment } = prescription;
  const owner = appointment.owner;
  const rxNumber = prescription.id.slice(-8).toUpperCase();
  const medicationLabel = [medication.genericName, prescription.strength].filter(Boolean).join(" ");
  const directions = [prescription.dose, prescription.route, prescription.frequency, prescription.duration]
    .filter(Boolean)
    .join(", ");

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:px-8 sm:py-12 print:max-w-none print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton label="Print medication label" />
      </div>

      <div className="rounded-xl border-2 border-brand-teal bg-white p-6 text-sm shadow-sm print:border print:shadow-none">
        <div className="border-b-2 border-brand-teal pb-2 text-center">
          <p className="font-extrabold uppercase tracking-wide text-brand-teal">Animal Aid Alliance</p>
          <p className="text-xs text-neutral-500">Spay &amp; Neuter Clinic</p>
        </div>

        {medication.controlledSubstance && (
          <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-center text-xs font-semibold text-amber-800">
            Controlled substance — see controlled-substance log
          </p>
        )}

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
          <div>
            <dt className="text-xs text-neutral-500">Patient</dt>
            <dd className="font-semibold text-neutral-900">{patient.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Owner</dt>
            <dd className="font-semibold text-neutral-900">
              {owner.firstName} {owner.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Rx #</dt>
            <dd className="text-neutral-800">{rxNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Date</dt>
            <dd className="text-neutral-800">{new Date(prescription.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>

        <div className="mt-3 border-t border-neutral-200 pt-3">
          <p className="text-xs text-neutral-500">Medication</p>
          <p className="font-semibold text-neutral-900">{medicationLabel}</p>
        </div>

        <div className="mt-3">
          <p className="text-xs text-neutral-500">Directions</p>
          <p className="text-neutral-800">{directions || "—"}</p>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-neutral-200 pt-3">
          <div>
            <dt className="text-xs text-neutral-500">Begin</dt>
            <dd className="text-neutral-800">
              {new Date(prescription.startAt).toLocaleDateString()}{" "}
              {new Date(prescription.startAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Quantity</dt>
            <dd className="text-neutral-800">{prescription.quantity}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Prescriber</dt>
            <dd className="text-neutral-800">{prescribingVeterinarian.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Clinic contact</dt>
            <dd className="text-neutral-800">{appointment.clinicLocation.phone ?? "—"}</dd>
          </div>
        </dl>

        <p className="mt-4 border-t border-neutral-200 pt-2 text-center text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
          For veterinary use only &bull; Keep out of reach of children and animals
        </p>
      </div>
    </main>
  );
}
