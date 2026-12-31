import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function OwnersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { q } = await searchParams;
  const query = q?.trim();

  const owners = await prisma.owner.findMany({
    where: {
      voidedAt: null,
      ...(query
        ? {
            OR: [
              { firstName: { contains: query, mode: "insensitive" } },
              { lastName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { primaryPhone: { contains: query, mode: "insensitive" } },
              { patients: { some: { name: { contains: query, mode: "insensitive" }, voidedAt: null } } },
            ],
          }
        : {}),
    },
    include: { patients: { where: { voidedAt: null } } },
    orderBy: { lastName: "asc" },
    take: 100,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Owners &amp; patients</h1>
        <div className="flex gap-2">
          <a
            href={`/api/owners/export${query ? `?q=${encodeURIComponent(query)}` : ""}`}
            className="rounded-md bg-brand-pink px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
          >
            Export owners CSV
          </a>
          <a
            href="/api/patients/export"
            className="rounded-md border border-brand-pink px-4 py-2 text-xs font-semibold text-brand-pink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink/10 active:translate-y-0"
          >
            Export patients CSV
          </a>
        </div>
      </div>

      <form method="GET" className="mt-6">
        <input
          name="q"
          type="text"
          defaultValue={query}
          placeholder="Search owner name, phone, email, or pet name…"
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20 sm:text-sm sm:max-w-md"
        />
      </form>

      <div className="mt-6 space-y-2">
        {owners.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-sm text-neutral-500 shadow-sm">
            No owners match.
          </p>
        ) : (
          owners.map((owner) => (
            <Link
              key={owner.id}
              href={`/owners/${owner.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-3 shadow-sm transition-shadow duration-150 hover:shadow-md"
            >
              <div>
                <p className="font-medium text-neutral-900">
                  {owner.firstName} {owner.lastName}
                </p>
                <p className="text-xs text-neutral-500">
                  {owner.primaryPhone ?? "—"}
                  {owner.email && ` · ${owner.email}`}
                </p>
              </div>
              <p className="text-xs text-neutral-400">
                {owner.patients.length} patient{owner.patients.length === 1 ? "" : "s"}
                {owner.patients.length > 0 && `: ${owner.patients.map((p) => p.name).join(", ")}`}
              </p>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
