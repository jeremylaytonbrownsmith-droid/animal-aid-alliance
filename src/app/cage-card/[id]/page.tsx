import { notFound, redirect } from "next/navigation";
import { formatDate } from "@/lib/format";
import { toLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateAge, formatAge } from "@/lib/patients/age";
import { PrintButton } from "@/components/PrintButton";
import { Barcode } from "@/components/Barcode";

export const dynamic = "force-dynamic";

// Spec section 7's print requirement. Layout follows the real cage-card
// pattern noted in DECISIONS.md (observed in ClinicHQ, a competitor
// product used only as a UI/UX reference, never a copy source): patient
// + owner identity, breed/age/weight/color, the day's service list, and
// a staff checklist marked by hand with a pen while the patient moves
// through the day — not an interactive form.
const CHECKLIST = ["Dr. Exam", "Pre-med", "Nutrical", "Snack", "Sx"];

export default async function CageCardPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: true,
      owner: true,
      appointmentServices: { include: { service: true, servicePackage: true } },
    },
  });
  if (!appointment) notFound();

  const { patient, owner } = appointment;
  const age = patient.birthDateActual
    ? formatAge(calculateAge(patient.birthDateActual, false))
    : patient.birthDateEstimated
      ? formatAge(calculateAge(patient.birthDateEstimated, true))
      : "—";

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:px-8 sm:py-12 print:max-w-none print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton label="Print cage card" />
      </div>

      <div className="rounded-xl border-2 border-brand-teal bg-white p-6 shadow-sm print:border print:shadow-none">
        <div className="flex items-baseline justify-between border-b-2 border-brand-teal pb-2">
          <h1 className="text-2xl font-semibold text-neutral-900">{patient.name}</h1>
          <span className="text-sm text-neutral-500">{formatDate(appointment.scheduledDate)}</span>
        </div>

        <div className="mt-3 flex flex-col items-center">
          <Barcode value={appointment.id} height={36} />
          <span className="mt-1 text-[10px] tracking-wide text-neutral-400">{appointment.id}</span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-neutral-500">Owner</dt>
            <dd className="font-semibold text-neutral-900">
              {owner.firstName} {owner.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Procedure</dt>
            <dd className="font-semibold text-neutral-900">{toLabel(appointment.appointmentType)}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Species and breed</dt>
            <dd className="text-neutral-800">
              {toLabel(patient.species)}
              {patient.primaryBreed && ` / ${patient.primaryBreed}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Color</dt>
            <dd className="text-neutral-800">{patient.color ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Age</dt>
            <dd className="text-neutral-800">{age}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Weight</dt>
            <dd className="text-neutral-800">{patient.weightLb ? `${patient.weightLb} lb` : "—"}</dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-neutral-200 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Services</p>
          {appointment.appointmentServices.length === 0 ? (
            <p className="mt-1 text-sm text-neutral-400">None booked</p>
          ) : (
            <ul className="mt-1 text-sm text-neutral-800">
              {appointment.appointmentServices.map((line) => (
                <li key={line.id}>• {line.service?.name ?? line.servicePackage?.name ?? "Service"}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 border-t border-neutral-200 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Checklist</p>
          <div className="mt-2 grid grid-cols-2 gap-y-2 text-sm">
            {CHECKLIST.map((item) => (
              <label key={item} className="flex items-center gap-2 text-neutral-800">
                <span className="inline-block h-4 w-4 border-2 border-neutral-400" aria-hidden="true" />
                {item}
              </label>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
