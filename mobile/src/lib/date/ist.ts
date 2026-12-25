const IST_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIstShiftedDate(date: Date): Date {
  return new Date(date.getTime() + IST_OFFSET_MS);
}

function formatManualTime(shifted: Date): string {
  const h24 = shifted.getUTCHours();
  const min = String(shifted.getUTCMinutes()).padStart(2, "0");
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${period}`;
}

export function getIstDayKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "unknown";
  const shifted = toIstShiftedDate(date);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIstDayHeader(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Scheduled";

  const key = getIstDayKey(iso);
  const todayKey = getIstDayKey(new Date().toISOString());
  const tomorrowKey = getIstDayKey(new Date(Date.now() + 86_400_000).toISOString());

  if (key === todayKey) return "Today";
  if (key === tomorrowKey) return "Tomorrow";

  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: IST_TIMEZONE,
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    const s = toIstShiftedDate(date);
    return `${WEEKDAYS[s.getUTCDay()]}, ${String(s.getUTCDate()).padStart(2, "0")} ${MONTHS[s.getUTCMonth()]} ${s.getUTCFullYear()}`;
  }
}

export function formatIstTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: IST_TIMEZONE,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
    return `${formatted.toUpperCase()} IST`;
  } catch {
    return `${formatManualTime(toIstShiftedDate(date))} IST`;
  }
}

export function formatIstDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: IST_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
    return `${formatted} IST`;
  } catch {
    const s = toIstShiftedDate(date);
    return `${String(s.getUTCDate()).padStart(2, "0")} ${MONTHS[s.getUTCMonth()]}, ${formatManualTime(s)} IST`;
  }
}

/**
 * Display hint only: actual link access is enforced by RLS in PostgreSQL.
 */
export function isWithinJoinWindowHint(
  startsAtIso: string,
  durationMinutes: number,
  nowMs = Date.now()
): boolean {
  const startMs = new Date(startsAtIso).getTime();
  if (Number.isNaN(startMs)) return false;
  const openMs = startMs - 15 * 60_000;
  const endMs = startMs + durationMinutes * 60_000;
  return nowMs >= openMs && nowMs <= endMs;
}
