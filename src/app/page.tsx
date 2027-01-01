import Link from "next/link";
import { formatTime } from "@/lib/format";
import { toLabel } from "@/lib/labels";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { Icon, type IconName } from "@/components/icons";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: "bg-neutral-100 text-neutral-600",
  CHECKED_IN: "bg-brand-slate-tint text-brand-teal",
  PRE_OP: "bg-amber-100 text-amber-700",
  ANESTHESIA: "bg-amber-100 text-amber-700",
  SURGERY: "bg-amber-100 text-amber-700",
  VACCINATION_MICROCHIP: "bg-amber-100 text-amber-700",
  RECOVERY: "bg-blue-100 text-blue-700",
  READY_FOR_DISCHARGE: "bg-emerald-100 text-emerald-700",
  DISCHARGED: "bg-emerald-100 text-emerald-700",
  MEDICAL_HOLD: "bg-red-100 text-red-700",
  CANCELLED: "bg-neutral-100 text-neutral-400",
  NO_SHOW: "bg-neutral-100 text-neutral-400",
};

// Appointment statuses from check-in onward, i.e. the patient is physically
// at the clinic (as opposed to merely scheduled).
const CHECKED_IN_OR_LATER = [
  "CHECKED_IN",
  "PRE_OP",
  "ANESTHESIA",
  "SURGERY",
  "VACCINATION_MICROCHIP",
  "RECOVERY",
  "READY_FOR_DISCHARGE",
] as const;

const IN_PROCEDURE = ["ANESTHESIA", "SURGERY"] as const;

/** Color marks the boxes staff act on. They return to plain when the count is zero. */
const TONES = {
  plain: {
    box: "border-neutral-200 bg-white",
    icon: "bg-brand-slate-tint text-brand-teal",
    value: "text-neutral-900",
    text: "text-neutral-600",
  },
  surgery: {
    box: "border-pink-200 bg-pink-50",
    icon: "bg-pink-100 text-brand-pink-dark",
    value: "text-pink-900",
    text: "text-pink-800",
  },
  stock: {
    box: "border-amber-200 bg-amber-50",
    icon: "bg-amber-100 text-amber-700",
    value: "text-amber-900",
    text: "text-amber-800",
  },
};

function comparedToYesterday(today: number, yesterday: number) {
  const delta = today - yesterday;
  return delta === 0 ? "Same as yesterday" : `${delta > 0 ? "+" : ""}${delta} from yesterday`;
}

function StatTile({
  icon,
  tone,
  value,
  label,
  detail,
  href,
}: {
  icon: IconName;
  tone: keyof typeof TONES;
  value: number;
  label: string;
  detail: string;
  href: string;
}) {
  const colors = TONES[value === 0 ? "plain" : tone];
  return (
    <Link
      href={href}
      className={`flex flex-col gap-3 rounded-xl border p-3.5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:flex-row sm:items-center lg:flex-col lg:items-start xl:flex-row xl:items-center ${colors.box}`}
    >
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colors.icon}`}>
        <Icon name={icon} className="h-7 w-7" />
      </div>
      <div className="w-full min-w-0">
        <p className={`text-2xl font-semibold leading-tight tabular-nums ${colors.value}`}>{value}</p>
        <p className={`text-sm font-medium tracking-tight ${colors.value}`}>{label}</p>
        <p className={`truncate text-xs ${colors.text}`} title={detail}>
          {detail}
        </p>
      </div>
    </Link>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);
  const todayRange = { gte: startOfToday, lt: endOfToday };

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const yesterdayRange = { gte: startOfYesterday, lt: startOfToday };

  const [
    todaysAppointments,
    checkedInCount,
    lowStockItems,
    unwitnessedWasteCount,
    medicalHoldCount,
    yesterdayAppointmentCount,
    yesterdayCheckedInCount,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { scheduledDate: todayRange },
      include: { patient: true, owner: true },
      orderBy: { scheduledDate: "asc" },
    }),
    prisma.appointment.count({ where: { scheduledDate: todayRange, status: { in: [...CHECKED_IN_OR_LATER] } } }),
    prisma.inventoryItem.findMany({
      where: { voidedAt: null, reorderThresholdQty: { not: null } },
      select: { name: true, quantityOnHand: true, reorderThresholdQty: true },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.count({
      where: { type: "WASTED", witnessedByStaffId: null, inventoryItem: { controlledSubstance: true } },
    }),
    prisma.appointment.count({ where: { status: "MEDICAL_HOLD" } }),
    prisma.appointment.count({ where: { scheduledDate: yesterdayRange } }),
    prisma.appointment.count({ where: { scheduledDate: yesterdayRange, status: { in: [...CHECKED_IN_OR_LATER] } } }),
  ]);

  const inProcedure = todaysAppointments.filter((apt) => IN_PROCEDURE.some((status) => status === apt.status));
  const lowStock = lowStockItems.filter(
    (item) => item.reorderThresholdQty !== null && item.quantityOnHand <= item.reorderThresholdQty,
  );
  const lowStockCount = lowStock.length;

  const stats: React.ComponentProps<typeof StatTile>[] = [
    {
      icon: "calendar",
      tone: "plain",
      value: todaysAppointments.length,
      label: "Today’s appointments",
      detail: comparedToYesterday(todaysAppointments.length, yesterdayAppointmentCount),
      href: "/schedule",
    },
    {
      icon: "clipboard",
      tone: "plain",
      value: checkedInCount,
      label: "Checked in today",
      detail: comparedToYesterday(checkedInCount, yesterdayCheckedInCount),
      href: "/board",
    },
    {
      icon: "pulse",
      tone: "surgery",
      value: inProcedure.length,
      label: "In surgery",
      detail: inProcedure.map((apt) => apt.patient.name).join(", ") || "No patients right now",
      href: "/board",
    },
    {
      icon: "alert",
      tone: "stock",
      value: lowStockCount,
      label: "Low in stock",
      detail: lowStock.map((item) => item.name).join(", ") || "Nothing to reorder",
      href: "/inventory",
    },
  ];

  const attention: { icon: IconName; tint: string; iconColor: string; text: string; href: string }[] = [];
  if (lowStockCount > 0) {
    attention.push({
      icon: "box",
      tint: "bg-amber-50",
      iconColor: "text-amber-600",
      text: `${lowStockCount} ${lowStockCount === 1 ? "item is" : "items are"} low in stock`,
      href: "/inventory",
    });
  }
  if (unwitnessedWasteCount > 0) {
    attention.push({
      icon: "file",
      tint: "bg-pink-50",
      iconColor: "text-brand-pink-dark",
      text: `${unwitnessedWasteCount} controlled-substance waste transaction${unwitnessedWasteCount === 1 ? "" : "s"} ${unwitnessedWasteCount === 1 ? "is" : "are"} missing a witness`,
      href: "/inventory",
    });
  }
  if (medicalHoldCount > 0) {
    attention.push({
      icon: "alert",
      tint: "bg-red-50",
      iconColor: "text-red-600",
      text: `${medicalHoldCount} patient${medicalHoldCount === 1 ? "" : "s"} ${medicalHoldCount === 1 ? "is" : "are"} on medical hold`,
      href: "/board",
    });
  }

  const patientsToday = todaysAppointments.filter((a) => a.status !== "CANCELLED" && a.status !== "NO_SHOW").length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const summary =
    patientsToday === 0
      ? "No patients are scheduled today."
      : patientsToday === 1
        ? "1 patient is scheduled today."
        : `${patientsToday} patients are scheduled today.`;

  const todayLabel = startOfToday.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 sm:text-3xl">{greeting}</h1>
          <p className="mt-1 text-base text-neutral-600">{summary}</p>
        </div>
        <div className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium text-neutral-600">
          {todayLabel}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 lg:grid-cols-4 2xl:gap-4">
        {stats.map((stat) => (
          <StatTile key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-6 sm:mt-8 lg:flex-row lg:items-start">
        <div className="flex-[2] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <h2 className="font-semibold text-neutral-900">Today&rsquo;s live board</h2>
            <Link href="/board" className="tap text-xs font-semibold text-brand-teal hover:underline">
              View full board
            </Link>
          </div>
          <div className="flex flex-col gap-2.5 p-4">
            {todaysAppointments.map((appt) => (
              <Link
                key={appt.id}
                href={`/patients/${appt.patient.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3 transition-colors duration-150 hover:bg-brand-slate-tint/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {appt.patient.name}{" "}
                    <span className="font-normal text-neutral-400">
                      {appt.owner.firstName} {appt.owner.lastName}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    {formatTime(appt.scheduledDate)}, {toLabel(appt.appointmentType).toLowerCase()}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${STATUS_STYLES[appt.status] ?? "bg-neutral-100 text-neutral-600"}`}
                >
                  {toLabel(appt.status)}
                </span>
              </Link>
            ))}
            {todaysAppointments.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-neutral-400">No appointments scheduled for today.</p>
            )}
          </div>
        </div>

        <div className="flex-1 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm lg:min-w-[280px]">
          <h2 className="font-semibold text-neutral-900">Needs attention</h2>
          <div className="mt-4 flex flex-col gap-4">
            {attention.map((item) => (
              <Link key={item.text} href={item.href} className="group flex items-start gap-3">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.tint} ${item.iconColor}`}>
                  <Icon name={item.icon} className="h-4 w-4" />
                </div>
                <p className="pt-0.5 text-sm leading-snug text-neutral-600 group-hover:text-neutral-900">
                  {item.text}
                </p>
              </Link>
            ))}
            {attention.length === 0 && <p className="text-sm text-neutral-400">Nothing needs attention right now.</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
