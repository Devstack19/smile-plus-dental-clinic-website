import { addDays, istDate, istTime, weekdayOf } from "./time";
type H = { weekday: number; opens: string; closes: string };
export function openStatus(hours: H[], now = new Date()): { open: true; until: string } | { open: false; weekday: number; at: string; today: boolean } | null {
  const date = istDate(now), t = istTime(now);
  const today = hours.filter((h) => h.weekday === weekdayOf(date));
  const cur = today.find((h) => h.opens.slice(0, 5) <= t && t < h.closes.slice(0, 5));
  if (cur) return { open: true, until: cur.closes };
  for (let i = 0; i < 8; i++) {
    const wd = weekdayOf(addDays(date, i));
    const next = hours.filter((h) => h.weekday === wd && (i > 0 || h.opens.slice(0, 5) > t)).sort((a, b) => a.opens.localeCompare(b.opens))[0];
    if (next) return { open: false, weekday: wd, at: next.opens, today: i === 0 };
  }
  return null;
}
