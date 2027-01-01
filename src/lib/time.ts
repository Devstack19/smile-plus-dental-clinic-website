/** The clinic runs on Asia/Kolkata, a fixed +05:30 with no daylight saving. */
export const TZ = "Asia/Kolkata";
const OFFSET = 330 * 60000;
export const istDate = (d: Date = new Date()) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
export const istTime = (d: Date) => new Date(d.getTime() + OFFSET).toISOString().slice(11, 16);
export const fromIst = (date: string, time: string) => new Date(`${date}T${time.slice(0, 5)}:00+05:30`);
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

const tag = { en: "en-IN", gu: "gu-IN", hi: "hi-IN" } as const;
export type Loc = keyof typeof tag;
/** Latin digits in every language, because references, phone numbers and times are shared with staff. */
const f = (l: Loc, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${tag[l]}-u-nu-latn`, { timeZone: TZ, ...o });
export const fmtDate = (d: Date | string, l: Loc = "en") => f(l, { day: "numeric", month: "short", year: "numeric" }).format(typeof d === "string" ? fromIst(d, "12:00") : d);
export const fmtDateLong = (d: Date | string, l: Loc = "en") => f(l, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(typeof d === "string" ? fromIst(d, "12:00") : d);
export const fmtTime = (d: Date | string, l: Loc = "en") => f(l, { hour: "numeric", minute: "2-digit", hour12: true }).format(typeof d === "string" ? fromIst("2026-01-01", d) : d);
export const fmtDateTime = (d: Date, l: Loc = "en") => `${fmtDate(d, l)}, ${fmtTime(d, l)}`;
export const weekdayName = (i: number, l: Loc = "en", w: "long" | "short" = "long") => f(l, { weekday: w }).format(fromIst(addDays("2026-01-04", i), "12:00"));
