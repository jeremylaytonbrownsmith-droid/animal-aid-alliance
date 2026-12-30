import { prisma } from "@/lib/prisma";

export async function AppFooter() {
  const location = await prisma.clinicLocation.findFirst({ where: { active: true }, orderBy: { name: "asc" } });

  return (
    <footer className="print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>
          Animal Aid Alliance &middot; Spay &amp; Neuter Clinic EMR &middot; &copy; {new Date().getFullYear()}
        </span>
        {location && (
          <span>
            {location.name}
            {location.phone && ` · ${location.phone}`}
            {location.city && location.state && ` · ${location.city}, ${location.state}`}
          </span>
        )}
      </div>
    </footer>
  );
}
