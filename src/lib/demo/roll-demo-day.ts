import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { CLINIC_TIME_ZONE } from "@/lib/time/clinic-time";
import { calendarDaysBetween, DEMO_TODAY_PREFIX, DEMO_UPCOMING_PREFIX, minutesInStage } from "./demo-day";

const STALE_AFTER_MS = 2 * 60 * 60 * 1000;

const OPEN_STATUSES = [
  "CHECKED_IN",
  "PRE_OP",
  "ANESTHESIA",
  "SURGERY",
  "VACCINATION_MICROCHIP",
  "RECOVERY",
  "READY_FOR_DISCHARGE",
  "MEDICAL_HOLD",
] as const;

const VISIT_TIMESTAMPS: [table: string, columns: string[]][] = [
  ["check_in_records", ["arrivedAt", "lastFoodAt"]],
  ["pre_op_exams", ["examTime", "veterinarianSignedAt"]],
  ["surgical_records", ["surgeryStartAt", "surgeryEndAt", "surgeonSignedAt"]],
  ["recovery_records", ["recoveryArrivalAt", "extubatedAt", "clearedForDischargeAt"]],
  ["payments", ["collectedAt", "createdAt"]],
  ["prescriptions", ["startAt", "dispensedAt", "createdAt"]],
];

/** SQL that adds whole days on the clinic's clock, so 8:00 AM stays 8:00 AM
 * across a daylight-saving change. Columns hold UTC without a zone. */
function shifted(column: string, days: number) {
  const name = Prisma.raw(`"${column}"`);
  return Prisma.sql`${name} = ((${name} AT TIME ZONE 'UTC' AT TIME ZONE ${CLINIC_TIME_ZONE}) + make_interval(days => ${days}::int)) AT TIME ZONE ${CLINIC_TIME_ZONE} AT TIME ZONE 'UTC'`;
}

/** Keeps the demo's clinic day on the current date, so the dashboard and
 * live board are never empty for someone opening the demo days later.
 * Does nothing when the demo rows were never seeded. */
export async function rollDemoDayForward(actorId: string, now = new Date()): Promise<void> {
  try {
    const days = await prisma.$transaction(async (tx) => {
      // Locked so two simultaneous sign-ins can't both shift the dates.
      const [anchor] = await tx.$queryRaw<{ scheduledDate: Date }[]>`
        SELECT "scheduledDate" FROM "appointments"
        WHERE "id" LIKE ${`${DEMO_TODAY_PREFIX}%`} ORDER BY "id" LIMIT 1 FOR UPDATE`;
      if (!anchor) return 0;

      const elapsed = Math.max(0, calendarDaysBetween(anchor.scheduledDate, now));
      if (elapsed > 0) {
        await tx.$executeRaw`
          UPDATE "appointments" SET ${shifted("scheduledDate", elapsed)}
          WHERE "id" LIKE ${`${DEMO_TODAY_PREFIX}%`} OR "id" LIKE ${`${DEMO_UPCOMING_PREFIX}%`}`;
        for (const [table, columns] of VISIT_TIMESTAMPS) {
          await tx.$executeRaw`
            UPDATE ${Prisma.raw(`"${table}"`)} SET ${Prisma.join(columns.map((column) => shifted(column, elapsed)))}
            WHERE "id" LIKE 'demo-%' AND "appointmentId" LIKE ${`${DEMO_TODAY_PREFIX}%`}`;
        }
        for (const [table, column] of [
          ["anesthesia_drug_entries", "administeredAt"],
          ["anesthesia_monitoring_entries", "recordedAt"],
        ]) {
          await tx.$executeRaw`
            UPDATE ${Prisma.raw(`"${table}"`)} SET ${shifted(column, elapsed)}
            WHERE "id" LIKE ${`demo-%-${DEMO_TODAY_PREFIX}%`}`;
        }
      }

      const open = await tx.appointment.findMany({
        where: { id: { startsWith: DEMO_TODAY_PREFIX }, status: { in: [...OPEN_STATUSES] } },
        orderBy: { id: "asc" },
        select: { id: true, statusChangedAt: true },
      });
      const idle = open.every((visit) => now.getTime() - visit.statusChangedAt.getTime() > STALE_AFTER_MS);
      if (elapsed > 0 || idle) {
        for (const [index, visit] of open.entries()) {
          await tx.appointment.update({
            where: { id: visit.id },
            data: { statusChangedAt: new Date(now.getTime() - minutesInStage(index) * 60_000) },
          });
        }
      }
      return elapsed;
    });

    if (days > 0) {
      await logAction({ actorId, action: "DEMO_DAY_ROLLED_FORWARD", targetType: "Appointment", after: { days } });
    }
  } catch (error) {
    // Demo upkeep must never stop someone signing in.
    console.error("Demo day roll-forward failed", error);
  }
}
