import Link from "next/link";
import { isDemoSite } from "@/lib/demo/is-demo-site";

/** Deliberately not hidden in print: a printed demo rabies certificate or
 * medication label should never pass for a real one. */
export async function DemoBanner({ signedIn }: { signedIn: boolean }) {
  if (!(await isDemoSite())) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      <span>
        <strong>Demo environment.</strong> All patients, owners, and records shown are fictional. Do not enter real
        information.
      </span>
      {signedIn && (
        <Link href="/tour" className="font-semibold underline underline-offset-2 hover:no-underline print:hidden">
          Take the quick tour
        </Link>
      )}
    </div>
  );
}
