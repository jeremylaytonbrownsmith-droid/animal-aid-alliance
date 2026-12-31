import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { BOARD_COLUMNS } from "./board-columns";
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
      <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">Live clinic board</h1>
      <p className="mt-1 text-sm text-neutral-500">
        All patients currently in the clinic. Those longest at their current step are listed first.
      </p>

      {appointments.length === 0 ? (
        <p className="mt-6 rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center text-neutral-500 shadow-sm">
          No patients are in the clinic right now.
        </p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div
            aria-hidden
            className={`hidden border-b border-neutral-200 bg-neutral-50 px-6 py-3 text-xs font-semibold text-neutral-600 ${BOARD_COLUMNS}`}
          >
            <span>Patient</span>
            <span>Veterinarian</span>
            <span>Current step</span>
            <span>Time at step</span>
            <span>Records</span>
            <span>Next step</span>
          </div>
          <ul className="divide-y divide-neutral-200">
            {appointments.map((appt) => (
              <BoardRow
                key={appt.id}
                appointmentId={appt.id}
                patientId={appt.patient.id}
                patientName={appt.patient.name}
                species={appt.patient.species}
                procedure={appt.surgeryCategory ?? appt.appointmentType}
                veterinarianName={appt.assignedVeterinarian?.name ?? null}
                crate={appt.checkInRecord?.crateAssignment ?? null}
                status={appt.status}
                statusChangedAt={appt.statusChangedAt.toISOString()}
              />
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
