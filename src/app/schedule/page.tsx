import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { BookingForm } from "./BookingForm";

export const dynamic = "force-dynamic";

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { patientId } = await searchParams;

  const [patients, locations, services, packages] = await Promise.all([
    prisma.patient.findMany({
      where: { voidedAt: null },
      include: { owner: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.clinicLocation.findMany({ where: { active: true } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.servicePackage.findMany({
      where: { active: true },
      include: { items: { include: { service: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">Schedule an appointment</h1>
      <p className="mt-1 text-sm text-neutral-500">Book a visit. Surgery slots are limited each day.</p>

      <BookingForm
        patients={patients.map((p) => ({
          id: p.id,
          name: p.name,
          ownerId: p.ownerId,
          ownerName: `${p.owner.firstName} ${p.owner.lastName}`,
        }))}
        locations={locations.map((l) => ({ id: l.id, name: l.name }))}
        services={services.map((s) => ({ id: s.id, name: s.name, priceCents: s.priceCents }))}
        packages={packages.map((pkg) => ({
          id: pkg.id,
          name: pkg.name,
          priceCents: pkg.priceCents,
          includes: pkg.items.map((item) => item.service.name),
        }))}
        preselectedPatientId={patientId}
      />
    </main>
  );
}
