/**
 * Lesson and exam times are shown in the server's time zone. Hosts such as Vercel
 * run on UTC, so set the school's own before anything else runs.
 */
export function register() {
  process.env.TZ = process.env.SCHOOL_TIME_ZONE || "Asia/Kolkata";
}
