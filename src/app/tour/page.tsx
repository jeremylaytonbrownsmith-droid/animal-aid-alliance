import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canManageFinance, canSignClinicalRecord } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { isDemoSite } from "@/lib/demo/is-demo-site";

export const dynamic = "force-dynamic";

type Step = { title: string; body: string; href: string; link: string };

const SHARED_STEPS: Step[] = [
  {
    title: "See the whole clinic day",
    body: "The dashboard shows every patient coming in today, where each one is, and anything that needs attention.",
    href: "/",
    link: "Open the dashboard",
  },
  {
    title: "Move a patient to the next step",
    body: "On the live board, find Pepper and use “Move patient to…” to choose Pre-op. This is how staff would track patients through the day.",
    href: "/board",
    link: "Open the live board",
  },
  {
    title: "Look at a patient’s full record",
    body: "Luna’s page has her visits, vaccines, microchip, and medication in one place. Click her rabies certificate to see the printable version.",
    href: "/patients/demo-patient-luna",
    link: "Open Luna’s record",
  },
];

const VET_STEPS: Step[] = [
  {
    title: "Sign a pre-op exam",
    body: "Waffles is waiting for one. Fill in what you like and sign it to see how an exam is recorded.",
    href: "/clinical/demo-today-05/exam",
    link: "Open Waffles’s exam",
  },
  {
    title: "Try the anesthesia dose check",
    body: "On Clementine’s record, enter Ketamine with a dose of 20 mg/kg. A warning appears because it’s outside the reference range.",
    href: "/clinical/demo-today-04/anesthesia",
    link: "Open Clementine’s anesthesia record",
  },
];

const STAFF_STEPS: Step[] = [
  {
    title: "Record a payment",
    body: "Pepper’s bill hasn’t been paid. Type an amount and click “Record payment” to watch the balance change. No money moves.",
    href: "/billing/demo-today-06",
    link: "Open Pepper’s bill",
  },
  {
    title: "Check the numbers for the board",
    body: "Surgeries, wellness visits, and money collected, by month or year. It exports to a spreadsheet.",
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
      <h1 className="text-2xl font-bold text-brand-teal sm:text-3xl">Quick tour</h1>
      <p className="mt-2 text-neutral-600">
        A few things to try, in any order. You can&rsquo;t break anything. To come back here, use the link in the yellow
        bar at the top of any page.
      </p>

      <ol className="mt-6 space-y-4">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-teal text-sm font-bold text-white"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="font-semibold text-neutral-900">{step.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              <Link
                href={step.href}
                className="mt-3 inline-block rounded-md bg-brand-pink px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-brand-pink-dark"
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
