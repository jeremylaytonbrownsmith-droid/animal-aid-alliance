import { CLINIC_TIME_ZONE } from "@/lib/time/clinic-time";

/** "Today" on the dashboard, board, and reports is computed in server-local
 * time, so the server has to run on the clinic's clock. Set here because
 * Vercel reserves the TZ environment variable. */
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    process.env.TZ = CLINIC_TIME_ZONE;
  }
}
