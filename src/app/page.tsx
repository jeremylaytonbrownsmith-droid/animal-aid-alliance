import Link from "next/link";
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

function DeltaBadge({ delta }: { delta: number }) {
  if (delta === 0) return <p className="mt-1 text-[11px] text-neutral-400">Same as yesterday</p>;
  return (
    <p className="mt-1 text-[11px] text-neutral-400">
      {delta > 0 ? "+" : ""}
      {delta} vs yesterday
    </p>
  );
}

function StatTile({
  icon,
  tint,
  iconColor,
  value,
  label,
  href,
  yesterday,
}: {
  icon: IconName;
  tint: string;
  iconColor: string;
  value: number;
  label: string;
  href: string;
  yesterday?: number;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint} ${iconColor}`}>
        <Icon name={icon} />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-tight text-neutral-900">{value}</p>
        <p className="mt-0.5 text-xs text-neutral-500">{label}</p>
        {yesterday !== undefined && <DeltaBadge delta={value - yesterday} />}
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
    inProcedureCount,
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
    prisma.appointment.count({ where: { scheduledDate: todayRange, status: { in: [...IN_PROCEDURE] } } }),
    prisma.inventoryItem.findMany({
      where: { voidedAt: null, reorderThresholdQty: { not: null } },
      select: { quantityOnHand: true, reorderThresholdQty: true },
    }),
    prisma.inventoryTransaction.count({
      where: { type: "WASTED", witnessedByStaffId: null, inventoryItem: { controlledSubstance: true } },
    }),
    prisma.appointment.count({ where: { status: "MEDICAL_HOLD" } }),
    prisma.appointment.count({ where: { scheduledDate: yesterdayRange } }),
    prisma.appointment.count({ where: { scheduledDate: yesterdayRange, status: { in: [...CHECKED_IN_OR_LATER] } } }),
  ]);

  const lowStockCount = lowStockItems.filter(
    (item) => item.reorderThresholdQty !== null && item.quantityOnHand <= item.reorderThresholdQty,
  ).length;

  const stats = [
    {
      icon: "calendar" as const,
      tint: "bg-brand-slate-tint",
      iconColor: "text-brand-teal-bright",
      value: todaysAppointments.length,
      label: "Today's appointments",
      href: "/schedule",
      yesterday: yesterdayAppointmentCount,
    },
    {
      icon: "clipboard" as const,
      tint: "bg-brand-slate-tint",
      iconColor: "text-brand-teal",
      value: checkedInCount,
      label: "Checked in today",
      href: "/board",
      yesterday: yesterdayCheckedInCount,
    },
    {
      icon: "pulse" as const,
      tint: "bg-pink-50",
      iconColor: "text-brand-pink-dark",
      value: inProcedureCount,
      label: "In surgery",
      href: "/board",
    },
    {
      icon: "alert" as const,
      tint: "bg-amber-50",
      iconColor: "text-amber-600",
      value: lowStockCount,
      label: "Low stock alerts",
      href: "/inventory",
    },
  ];

  const attention: { icon: IconName; tint: string; iconColor: string; text: string; href: string }[] = [];
  if (lowStockCount > 0) {
    attention.push({
      icon: "box",
      tint: "bg-amber-50",
      iconColor: "text-amber-600",
      text: `${lowStockCount} ${lowStockCount === 1 ? "supply is" : "supplies are"} running low`,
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

  const petsToday = todaysAppointments.filter((a) => a.status !== "CANCELLED" && a.status !== "NO_SHOW").length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const summary =
    petsToday === 0
      ? "No visits are scheduled today."
      : petsToday === 1
        ? "One pet is counting on you today."
        : `${petsToday} pets are counting on you today.`;

  const todayLabel = startOfToday.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-teal sm:text-3xl">{greeting}</h1>
          <p className="mt-1 text-base text-neutral-600">{summary}</p>
        </div>
        <div className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium text-neutral-600">
          {todayLabel}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatTile key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-6 sm:mt-8 lg:flex-row lg:items-start">
        <div className="flex-[2] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <h2 className="font-semibold text-neutral-900">Today&rsquo;s live board</h2>
            <Link href="/board" className="text-xs font-semibold text-brand-teal hover:underline">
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
                      — {appt.owner.firstName} {appt.owner.lastName}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    {appt.scheduledDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} &middot;{" "}
                    {toLabel(appt.appointmentType)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[appt.status] ?? "bg-neutral-100 text-neutral-600"}`}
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
