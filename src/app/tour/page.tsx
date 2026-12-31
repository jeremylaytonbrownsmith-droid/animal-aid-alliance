import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canManageFinance, canSignClinicalRecord } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { isDemoSite } from "@/lib/demo/is-demo-site";

export const dynamic = "force-dynamic";

type Step = { title: string; body: string; href: string; link: string };

const SHARED_STEPS: Step[] = [
  {
    title: "Review the clinic day",
    body: "The dashboard lists every patient scheduled today, their current status, and any items that need attention.",
    href: "/",
    link: "Open the dashboard",
  },
  {
    title: "Move a patient to the next step",
    body: "On the live board, find Pepper and use “Move patient to…” to select Pre-op. Staff use this to track each patient through the day.",
    href: "/board",
    link: "Open the live board",
  },
  {
    title: "Open a patient record",
    body: "Luna’s record brings together visits, vaccines, microchip, and prescriptions. Select the rabies certificate to view the printable version.",
    href: "/patients/demo-patient-luna",
    link: "Open Luna’s record",
  },
];

const VET_STEPS: Step[] = [
  {
    title: "Sign a pre-op exam",
    body: "Waffles is ready for a pre-op exam. Enter sample findings and sign the form to see how an exam is recorded.",
    href: "/clinical/demo-today-05/exam",
    link: "Open Waffles’s exam",
  },
  {
    title: "Test the anesthesia dose check",
    body: "On Clementine’s record, enter Ketamine with a dose of 20 mg/kg. A warning appears because it’s outside the reference range.",
    href: "/clinical/demo-today-04/anesthesia",
    link: "Open Clementine’s anesthesia record",
  },
];

const STAFF_STEPS: Step[] = [
  {
    title: "Record a payment",
    body: "Pepper has a balance due. Enter an amount and select “Record payment” to update the balance. No card is charged.",
    href: "/billing/demo-today-06",
    link: "Open Pepper’s bill",
  },
  {
    title: "View the board report",
    body: "Surgeries, wellness visits, and revenue by month, quarter, or year. The report can be exported to a spreadsheet.",
    href: "/reports/board?period=ytd",
    link: "Open the board report",
  },
];

export default async function TourPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!(await isDemoSite())) notFound();

  const signsRecords = canSignClinicalRecord(user.role);
  const steps = [
    ...SHARED_STEPS,
    ...(signsRecords ? VET_STEPS : STAFF_STEPS.filter((s) => canManageFinance(user.role) || !s.href.startsWith("/billing"))),
  ];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-2xl font-semibold text-neutral-900 sm:text-3xl">Quick tour</h1>
      <p className="mt-2 text-neutral-600">
        Complete these steps in any order. Nothing you enter affects real records. To return to this page, use the link in
        the yellow bar at the top.
      </p>

      <ol className="mt-6 space-y-4">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-teal text-sm font-medium text-white"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="font-semibold text-neutral-900">{step.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              <Link
                href={step.href}
                className="mt-3 inline-block rounded-md bg-brand-pink px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors duration-200 hover:bg-brand-pink-dark"
              >
                {step.link}
              </Link>
            </div>
          </li>
        ))}
      </ol>

      {!signsRecords && (
        <p className="mt-6 text-sm text-neutral-500">
          Exam and surgery records can only be signed from a veterinarian login, so they won&rsquo;t save from this one.
        </p>
      )}
    </main>
  );
}
