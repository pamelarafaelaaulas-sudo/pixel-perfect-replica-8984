// Mirrors SQL submit_group_checkin: date_trunc('week', now() AT TIME ZONE 'America/Campo_Grande')::date (Monday).
const ZONE = "America/Campo_Grande";

/** Monday (YYYY-MM-DD) of the school week that contains `now`, in the school's time zone. */
export function checkinWeekStart(now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const local = new Date(`${day}T00:00:00Z`);
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  local.setUTCDate(local.getUTCDate() - sinceMonday);
  return local.toISOString().slice(0, 10);
}

/** True while the team has no check-in for the current week. */
export function checkinPending(checkins: readonly { week_start: string }[], now: Date = new Date()): boolean {
  const week = checkinWeekStart(now);
  return !checkins.some((c) => c.week_start === week);
}
