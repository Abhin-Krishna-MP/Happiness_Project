/** Pure calendar-range maths on yyyy-mm-dd strings (IST calendar days, no timezone surprises). */
export type CalView = "month" | "week" | "day" | "agenda";
const DAY = 86_400_000;
const parse = (s: string) => new Date(`${s}T00:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const validDay = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s).getTime()) && fmt(parse(s)) === s;
export const addDays = (s: string, n: number) => fmt(new Date(parse(s).getTime() + n * DAY));

export function calendarRange(view: CalView, anchor: string) {
  const a = parse(anchor);
  if (view === "month") {
    const first = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1)); const next = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 1)); const prev = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() - 1, 1));
    return { start: fmt(first), days: Math.round((next.getTime() - first.getTime()) / DAY), prev: fmt(prev), next: fmt(next), label: first.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }) };
  }
  if (view === "week") {
    const dow = (a.getUTCDay() + 6) % 7; // Monday = 0
    const start = addDays(anchor, -dow); const end = addDays(start, 6);
    const f = (s: string, y = false) => parse(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(y ? { year: "numeric" } : {}), timeZone: "UTC" });
    return { start, days: 7, prev: addDays(start, -7), next: addDays(start, 7), label: `${f(start)} – ${f(end, true)}` };
  }
  return { start: anchor, days: view === "day" ? 1 : 60, prev: addDays(anchor, view === "day" ? -1 : -30), next: addDays(anchor, view === "day" ? 1 : 30), label: view === "day" ? a.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "Next 60 days" };
}

/** Whole days of [startAt,endAt) that fall inside the [monthStart, +days) window, counted in IST days. */
export function overlapDays(startAt: Date, endAt: Date, windowStartDay: string, days: number) {
  const ws = new Date(`${windowStartDay}T00:00:00+05:30`).getTime(), we = ws + days * DAY;
  const s = Math.max(startAt.getTime(), ws), e = Math.min(endAt.getTime(), we);
  return e > s ? Math.ceil((e - s) / DAY - 1e-9) : 0;
}
