/** Time zone helpers built on Intl only. Offsets are always worked out for the date in question (DST-safe). */

const partsFmt = new Map<string, Intl.DateTimeFormat>();
function parts(at: Date, timeZone: string) {
  let f = partsFmt.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    partsFmt.set(timeZone, f);
  }
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(at)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o as { year: number; month: number; day: number; hour: number; minute: number };
}

export function isTimeZone(zone: string): boolean {
  if (!/^[A-Za-z]+(\/[A-Za-z0-9_+-]+)*$/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Minutes ahead of UTC in `zone` at the instant `at`. */
export function offsetMinutes(at: Date, zone: string): number {
  const p = parts(at, zone);
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}

/** The instant at which the clocks in `zone` read `date` (YYYY-MM-DD) `time` (HH:mm). */
export function zonedToUtc(date: string, time: string, zone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, h, min);
  const guess = wall - offsetMinutes(new Date(wall), zone) * 60000;
  return new Date(wall - offsetMinutes(new Date(guess), zone) * 60000);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD and HH:mm as read in `zone`. */
export function wallTime(at: Date, zone: string) {
  const p = parts(at, zone);
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function offsetLabel(at: Date, zone: string): string {
  const o = offsetMinutes(at, zone);
  if (!o) return "UTC+0";
  const a = Math.abs(o);
  return `UTC${o < 0 ? "-" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${pad(a % 60)}` : ""}`;
}

/** "EST", "IST", "BST"… or "" when the browser only offers a GMT offset. */
export function zoneAbbr(at: Date, zone: string): string {
  for (const locale of ["en-US", "en-IN", "en-GB", "en-AU"]) {
    const v = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value;
    if (v && !/^(GMT|UTC)[+\-−]/.test(v)) return v;
  }
  return "";
}

export function formatIn(at: Date, zone: string, withDate = false): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hour: "numeric", minute: "2-digit",
    ...(withDate && { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
  }).format(at);
}
