import Link from "next/link";
import { toLabel } from "@/lib/labels";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { ClinicalGateBanner } from "@/components/ClinicalGateBanner";

export const dynamic = "force-dynamic";

export default async function VaccinationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const { error } = await searchParams;

  const [appointment, vets] = await Promise.all([
    prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        owner: true,
        microchipRecord: true,
        vaccinationRecords: { include: { rabiesCertificate: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.appUser.findMany({
      where: { role: { in: ["VETERINARIAN", "CLINIC_DIRECTOR"] }, active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!appointment) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <ClinicalGateBanner />
      <h1 className="mt-6 text-xl font-bold text-brand-teal sm:text-2xl">
        Vaccine and microchip record: {appointment.patient.name}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {appointment.owner.firstName} {appointment.owner.lastName}
      </p>

      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {decodeURIComponent(error)}
        </p>
      )}

      <div className="mt-6 space-y-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Vaccinations given this visit</h2>

          {appointment.vaccinationRecords.length > 0 && (
            <ul className="mb-4 space-y-2">
              {appointment.vaccinationRecords.map((v) => (
                <li
                  key={v.id}
                  className="rounded-md border border-neutral-200 px-3 py-2 text-sm transition-colors duration-150 hover:bg-brand-slate-tint"
                >
                  <span className="font-medium text-neutral-900">{v.product}</span>{" "}
                  <span className="text-neutral-500">
                    ({toLabel(v.vaccineType)}, {v.doseType.toLowerCase()}, lot {v.lotSerial})
                  </span>
                  {v.rabiesCertificate && (
                    <Link
                      href={`/rabies-certificate/${v.rabiesCertificate.id}`}
                      className="ml-2 rounded-full bg-brand-slate-tint px-2 py-0.5 text-xs font-semibold text-brand-teal hover:underline"
                    >
                      Rabies cert {v.rabiesCertificate.certificateNumber}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}

          <form
            action={`/api/appointments/${id}/vaccination`}
            method="POST"
            className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Vaccine type <span className="text-red-500">*</span>
              </label>
              <select
                name="vaccineType"
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="RABIES">Rabies</option>
                <option value="FVRCP">FVRCP</option>
                <option value="DAPP_DHPP">DA2PP / DHPP</option>
                <option value="FELV">FeLV</option>
                <option value="BORDETELLA">Bordetella</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <TextField label="Product" name="product" required />
            <TextField label="Manufacturer" name="manufacturer" required />
            <TextField label="Lot / serial" name="lotSerial" required />
            <DateField label="Expiration date" name="expirationDate" required />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Dose type <span className="text-red-500">*</span>
              </label>
              <select
                name="doseType"
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="INITIAL">Initial</option>
                <option value="BOOSTER">Booster</option>
              </select>
            </div>
            <TextField label="Dose" name="dose" required />
            <TextField label="Route" name="route" required />
            <TextField label="Site" name="site" required />
            <NumberField label="Duration (months, if known)" name="durationMonths" />
            <TextField label="Rabies tag # (rabies vaccine only)" name="tagNumber" />
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-1.5 block text-sm font-medium text-neutral-800">
                Supervising veterinarian <span className="text-red-500">*</span>
              </label>
              <select
                name="supervisingVeterinarianId"
                required
                defaultValue=""
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
              >
                <option value="" disabled>
                  Select veterinarian…
                </option>
                {vets.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <TextField label="Adverse reaction notes" name="adverseReactionNotes" />
            </div>
            <button
              type="submit"
              className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-2 lg:col-span-3"
            >
              Record vaccination
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-semibold text-neutral-900">Microchip</h2>
          {appointment.microchipRecord ? (
            <p className="text-sm text-neutral-600">
              Implanted: <strong>{appointment.microchipRecord.chipNumber}</strong>
              {appointment.microchipRecord.postImplantScanVerified ? " — scan verified" : " — scan not yet verified"}
            </p>
          ) : (
            <form
              action={`/api/appointments/${id}/microchip`}
              method="POST"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <TextField label="Chip number" name="chipNumber" required />
              <TextField label="Manufacturer" name="manufacturer" />
              <TextField label="Implantation site" name="implantationSite" />
              <TextField label="Registry" name="registryName" />
              <label className="flex items-center gap-2 text-sm text-neutral-700 sm:col-span-2">
                <input type="checkbox" name="postImplantScanVerified" className="h-4 w-4 rounded border-neutral-300" />
                Post-implant scan verified the chip reads correctly
              </label>
              <button
                type="submit"
                className="rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0 sm:col-span-2"
              >
                Record microchip
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function TextField({ label, name, required }: { label: string; name: string; required?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        name={name}
        type="text"
        required={required}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function NumberField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</label>
      <input
        name={name}
        type="number"
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}

function DateField({ label, name, required }: { label: string; name: string; required?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        name={name}
        type="date"
        required={required}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm"
      />
    </div>
  );
}
