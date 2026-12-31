import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";
import { REPORT_FILTERS } from "@/lib/reporting/daily-summary";
import { localDateKey } from "@/lib/time/clinic-time";

export async function GET(request: Request) {
  try {
    await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? localDateKey(new Date());
  const filter = searchParams.get("f");

  const startOfDay = new Date(`${date}T00:00:00`);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: { scheduledDate: { gte: startOfDay, lt: endOfDay } },
    include: { patient: true, owner: true, preOpExam: true, surgicalRecord: true },
    orderBy: { scheduledDate: "asc" },
  });

  const predicate = filter ? REPORT_FILTERS[filter] : null;
  const rows = appointments.filter((apt) =>
    predicate
      ? predicate({
          status: apt.status,
          appointmentType: apt.appointmentType,
          preOpExamDecision: apt.preOpExam?.decision ?? null,
          surgicalOutcome: apt.surgicalRecord?.outcome ?? null,
        })
      : true,
  );

  const csv = toCsv([
    ["Patient", "Owner", "Type", "Status", "Scheduled date"],
    ...rows.map((apt) => [
      apt.patient.name,
      `${apt.owner.firstName} ${apt.owner.lastName}`,
      apt.appointmentType,
      apt.status,
      apt.scheduledDate.toISOString(),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="aaa-report-${date}${filter ? `-${filter}` : ""}.csv"`,
    },
  });
}
