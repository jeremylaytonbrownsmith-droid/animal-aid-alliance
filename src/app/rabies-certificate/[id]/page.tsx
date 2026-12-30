import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { calculateAge, formatAge } from "@/lib/patients/age";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

// Spec section 13. Fields follow the national NASPHV Form 51 model,
// which NC practice uses as the de facto rabies vaccination certificate
// (DECISIONS.md) — the Commission's own rule on exact required fields
// (mandated by NCGS 130A-189) wasn't directly located, so this is the
// best-sourced model available, not a confirmed exact legal template.
// "Valid until" is administration + 1 year per NCGS 130A-189 / 10A NCAC
// 41G .0101, which overrides the vaccine's own labeled duration.
export default async function RabiesCertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const certificate = await prisma.rabiesCertificate.findUnique({
    where: { id },
    include: {
      vaccinationRecord: {
        include: {
          patient: { include: { owner: true } },
          administeringStaff: true,
          supervisingVeterinarian: true,
        },
      },
    },
  });
  if (!certificate) notFound();

  const { vaccinationRecord: v } = certificate;
  const { patient } = v;
  const owner = patient.owner;
  const age = patient.birthDateActual
    ? formatAge(calculateAge(patient.birthDateActual, false))
    : patient.birthDateEstimated
      ? formatAge(calculateAge(patient.birthDateEstimated, true))
      : "—";

  return (
    <main className="mx-auto max-w-lg px-4 py-8 sm:px-8 sm:py-12 print:max-w-none print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton label="Print rabies certificate" />
      </div>

      <div className="rounded-xl border-2 border-brand-teal bg-white p-6 text-sm shadow-sm print:border print:shadow-none">
        <div className="border-b-2 border-brand-teal pb-2 text-center">
          <p className="font-extrabold uppercase tracking-wide text-brand-teal">Rabies Vaccination Certificate</p>
          <p className="text-xs text-neutral-500">Animal Aid Alliance — Spay &amp; Neuter Clinic</p>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
          <div>
            <dt className="text-xs text-neutral-500">Certificate #</dt>
            <dd className="font-semibold text-neutral-900">{certificate.certificateNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Rabies tag #</dt>
            <dd className="text-neutral-800">{certificate.tagNumber ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Owner</dt>
            <dd className="font-semibold text-neutral-900">
              {owner.firstName} {owner.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Address</dt>
            <dd className="text-neutral-800">
              {[owner.street, owner.city, owner.state, owner.zip].filter(Boolean).join(", ") || "—"}
            </dd>
          </div>
        </dl>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-neutral-200 pt-3">
          <div>
            <dt className="text-xs text-neutral-500">Animal</dt>
            <dd className="font-semibold text-neutral-900">{patient.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Species / breed</dt>
            <dd className="text-neutral-800">
              {patient.species.toLowerCase()}
              {patient.primaryBreed && ` / ${patient.primaryBreed}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Sex</dt>
            <dd className="text-neutral-800">{patient.sex ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Color</dt>
            <dd className="text-neutral-800">{patient.color ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Age</dt>
            <dd className="text-neutral-800">{age}</dd>
          </div>
        </dl>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-neutral-200 pt-3">
          <div>
            <dt className="text-xs text-neutral-500">Vaccine manufacturer</dt>
            <dd className="text-neutral-800">{v.manufacturer}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Vaccine product</dt>
            <dd className="text-neutral-800">{v.product}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Lot / serial</dt>
            <dd className="text-neutral-800">{v.lotSerial}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Vaccine expiration</dt>
            <dd className="text-neutral-800">{new Date(v.expirationDate).toLocaleDateString()}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Date administered</dt>
            <dd className="text-neutral-800">{new Date(v.administrationDate).toLocaleDateString()}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-brand-teal">Certificate valid until</dt>
            <dd className="font-semibold text-neutral-900">{new Date(certificate.legalExpiresAt).toLocaleDateString()}</dd>
          </div>
        </dl>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-neutral-200 pt-3">
          <div>
            <dt className="text-xs text-neutral-500">Administered by</dt>
            <dd className="text-neutral-800">{v.administeringStaff.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Supervising veterinarian</dt>
            <dd className="text-neutral-800">
              {v.supervisingVeterinarian.name}
              {v.supervisingVeterinarian.licenseNumber && ` (NC Lic. #${v.supervisingVeterinarian.licenseNumber})`}
            </dd>
          </div>
        </dl>

        <p className="mt-4 border-t border-neutral-200 pt-2 text-center text-[11px] text-neutral-500">
          Valid for one year from the date administered per North Carolina law, regardless of the
          vaccine manufacturer&apos;s labeled duration. Keep this certificate with the animal&apos;s records.
        </p>
      </div>
    </main>
  );
}
