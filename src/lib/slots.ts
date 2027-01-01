import { fromIst, fromMin, istDate, toMin, weekdayOf } from "./time";

export type Window = { weekday: number; from: string; to: string };
export type Block = { starts_on: string; ends_on: string; start_time: string | null; end_time: string | null };
export type Busy = { starts_at: Date; ends_at: Date };
export type Schedule = {
  clinic: Window[]; doctor: Window[]; blocks: Block[]; busy: Busy[];
  step: number; duration: number; minNoticeMinutes: number; maxAdvanceDays: number; dailyLimit: number | null;
};

/** Pure slot calculation: clinic hours ∩ dentist hours − blocks − existing bookings, for one local date. */
export const slotsForDate = (date: string, s: Schedule, now = new Date()) => dayTimes(date, s, now).free;
/** `taken` holds times within working hours that others have booked. It says nothing about who or why. */
export function dayTimes(date: string, s: Schedule, now = new Date()): { free: string[]; taken: string[] } {
  const none = { free: [], taken: [] };
  const today = istDate(now);
  const daysAhead = (Date.parse(date) - Date.parse(today)) / 864e5;
  if (daysAhead < 0 || daysAhead > s.maxAdvanceDays) return none;
  const wd = weekdayOf(date);
  const clinic = s.clinic.filter((w) => w.weekday === wd);
  // A dentist with no personal schedule at all follows clinic hours. One with a schedule works only those days.
  const doctor = s.doctor.length ? s.doctor.filter((w) => w.weekday === wd) : clinic;
  const blocks = s.blocks.filter((b) => b.starts_on <= date && b.ends_on >= date);
  if (blocks.some((b) => !b.start_time)) return none;
  const busy = s.busy.filter((b) => istDate(b.starts_at) === date);
  const full = !!s.dailyLimit && busy.length >= s.dailyLimit;
  const earliest = now.getTime() + s.minNoticeMinutes * 60000;
  const out = new Set<string>(), gone = new Set<string>();
  for (const c of clinic) for (const d of doctor) {
    const from = Math.max(toMin(c.from), toMin(d.from)), to = Math.min(toMin(c.to), toMin(d.to));
    for (let m = Math.ceil(from / s.step) * s.step; m + s.duration <= to; m += s.step) {
      const start = fromIst(date, fromMin(m)).getTime(), end = start + s.duration * 60000;
      if (start < earliest) continue;
      if (blocks.some((b) => m < toMin(b.end_time!) && m + s.duration > toMin(b.start_time!))) continue;
      (full || busy.some((b) => start < b.ends_at.getTime() && end > b.starts_at.getTime()) ? gone : out).add(fromMin(m));
    }
  }
  return { free: [...out].sort(), taken: [...gone].sort() };
}
