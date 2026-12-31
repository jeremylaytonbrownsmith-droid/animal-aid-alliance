import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { BoardRow } from "./BoardRow";

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      scheduledDate: { gte: startOfToday, lt: endOfToday },
      status: { notIn: ["SCHEDULED", "DISCHARGED", "CANCELLED", "NO_SHOW"] },
    },
    include: {
      patient: true,
      owner: true,
      assignedVeterinarian: true,
      checkInRecord: true,
    },
    orderBy: { statusChangedAt: "asc" },
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-xl font-bold text-brand-teal sm:text-2xl">Live clinic board</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Everyone in the clinic right now, and how long they’ve been at each step.
      </p>

      <div className="mt-6 space-y-3">
        {appointments.map((appt) => (
          <BoardRow
            key={appt.id}
            appointmentId={appt.id}
            patientName={appt.patient.name}
            species={appt.patient.species}
            procedure={appt.surgeryCategory ?? appt.appointmentType}
            veterinarianName={appt.assignedVeterinarian?.name ?? null}
            crate={appt.checkInRecord?.crateAssignment ?? null}
            status={appt.status}
            statusChangedAt={appt.statusChangedAt.toISOString()}
          />
        ))}
        {appointments.length === 0 && (
          <p className="rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-400 shadow-sm">
            No one is currently in the clinic.
          </p>
        )}
      </div>
    </main>
  );
}
