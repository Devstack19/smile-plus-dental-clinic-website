"use client";
import { useEffect, useRef, useState } from "react";
import { getAvailability } from "@/actions/public";
import { Icon } from "@/components/ui/icons";
import { fill, type Locale, type Messages } from "@/i18n";
import { addDays, fmtDateLong, fmtTime, fromIst, istDate, weekdayName, weekdayOf } from "@/lib/time";

type Load = (from: string, days: number) => Promise<{ ok: true; slots: Record<string, string[]>; taken?: Record<string, string[]> } | { ok: false; error?: string }>;
type Common = { m: Messages; locale: Locale };
const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
const nextMonth = (d: string) => monthStart(addDays(monthStart(d), 32));
const TAG = { en: "en-IN", gu: "gu-IN", hi: "hi-IN" };

const NO_TIMES: Record<string, string[]> = {};
/** Loads the real free times for one month and keeps them fresh when the month changes or `version` is bumped. */
export function useSlots(doctorId: string, treatmentId: string, version = 0, load?: Load) {
  const [month, setMonth] = useState(() => monthStart(istDate()));
  const [data, setData] = useState<{ key: string; slots: Record<string, string[]>; taken?: Record<string, string[]>; error?: string } | null>(null);
  const key = `${doctorId}|${treatmentId}|${month}|${version}`;
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });
  useEffect(() => {
    if (!doctorId || !treatmentId) return;
    let live = true;
    const today = istDate(), from = month < today ? today : month, end = addDays(nextMonth(month), -1);
    const days = Math.round((Date.parse(end) - Date.parse(from)) / 864e5) + 1;
    (loader.current ? loader.current(from, days) : getAvailability(doctorId, treatmentId, from, days))
      .then((r) => { if (live) setData(r.ok ? { key, slots: r.slots, taken: "taken" in r ? r.taken : undefined } : { key, slots: {}, error: r.error ?? "generic" }); })
      .catch(() => { if (live) setData({ key, slots: {}, error: "generic" }); });
    return () => { live = false; };
  }, [key, doctorId, treatmentId, month]);
  const ready = data?.key === key;
  return { month, setMonth, slots: ready ? data.slots : {}, taken: (ready && data.taken) || NO_TIMES, loading: !ready, error: ready ? data.error : undefined };
}

export function Calendar({ m, locale, s, value, onPick, maxDate }: Common & { s: ReturnType<typeof useSlots>; value: string; onPick: (d: string) => void; maxDate: string }) {
  const first = weekdayOf(s.month), count = Math.round((Date.parse(nextMonth(s.month)) - Date.parse(s.month)) / 864e5);
  const title = new Intl.DateTimeFormat(`${TAG[locale]}-u-nu-latn`, { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(fromIst(s.month, "12:00"));
  const any = Object.values(s.slots).some((x) => x.length);
  return (
    <div className="max-w-xl rounded-[1.75rem] border border-rule bg-white/70 p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn btn-quiet !px-3" aria-label={m.booking.prevMonth} disabled={s.month <= monthStart(istDate())} onClick={() => s.setMonth(monthStart(addDays(s.month, -2)))}><Icon name="left" /></button>
        <p className="font-display text-2xl" aria-live="polite">{title}</p>
        <button type="button" className="btn btn-quiet !px-3" aria-label={m.booking.nextMonth} disabled={nextMonth(s.month) > maxDate} onClick={() => s.setMonth(nextMonth(s.month))}><Icon name="right" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center" aria-busy={s.loading}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => <span key={d} className="pb-1 text-[.95rem] text-ink-soft">{weekdayName(d, locale, "short")}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(s.month, i), n = s.slots[d]?.length ?? 0, free = n > 0, on = value === d, full = !free && !!s.taken[d]?.length;
          return <button key={d} type="button" disabled={!free} aria-pressed={on} aria-label={`${fmtDateLong(d, locale)}${free ? `, ${fill(m.x.slots.left, { n })}` : full ? `, ${m.x.slots.full}` : ""}`} data-date={d} style={i ? undefined : { gridColumnStart: first + 1 }} onClick={() => onPick(d)}
            className={`relative grid aspect-square max-h-[3.6rem] w-full place-items-center rounded-2xl text-lg tabular-nums transition-[background-color,box-shadow,scale] duration-200 ${on ? "bg-bronze-ink font-semibold text-white shadow-[0_8px_18px_-8px_#6b5238]" : free ? "bg-white font-semibold shadow-[inset_0_0_0_1.5px_#b89a6a] hover:bg-[#f6efdf] hover:shadow-[inset_0_0_0_2px_#6b5238] active:scale-95" : full ? "bg-marble/80 text-[#6a665d] line-through decoration-[1.5px]" : `text-[#77736a] ${s.loading ? "animate-pulse bg-marble/60" : ""}`}`}>{i + 1}</button>;
        })}
      </div>
      {!s.loading && s.error && <p role="alert" className="err mt-4">{m.errors[s.error as "rate"] ?? m.errors.generic}</p>}
      {!s.loading && !s.error && !any && <p className="mt-4" role="status">{m.booking.noDays}</p>}
      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[.95rem] text-ink-soft" aria-hidden><li className="flex items-center gap-2"><span className="size-4 rounded-md bg-white shadow-[inset_0_0_0_1.5px_#b89a6a]" />{m.x.slots.free}</li><li className="flex items-center gap-2"><span className="size-4 rounded-md bg-marble" />{m.x.slots.full}</li><li className="flex items-center gap-2"><span className="size-4 rounded-md bg-bronze-ink" />{m.x.slots.chosen}</li></ul>
      <p className="hint mt-3">{m.booking.clinicTz}</p>
    </div>
  );
}

export function Times({ m, locale, times, taken = [], value, onPick, loading }: Common & { times: string[]; taken?: string[]; value: string; onPick: (t: string) => void; loading?: boolean }) {
  if (loading) return <div role="status" className="grid grid-cols-[repeat(auto-fill,minmax(7.25rem,1fr))] gap-2"><span className="sr-only">{m.common.loading}</span>{Array.from({ length: 8 }, (_, i) => <span key={i} className="h-[3.25rem] animate-pulse rounded-2xl bg-marble" />)}</div>;
  if (!times.length) return <p role="status" className="text-lg">{m.booking.noSlots}</p>;
  const all = [...times, ...taken].sort(), groups = [["morning", all.filter((t) => t < "12:00")], ["afternoon", all.filter((t) => t >= "12:00" && t < "17:00")], ["evening", all.filter((t) => t >= "17:00")]] as const;
  return <div className="space-y-7">{groups.filter(([, t]) => t.length).map(([g, ts]) => (
    <fieldset key={g}><legend className="mb-2.5 flex w-full items-baseline justify-between gap-4"><span className="font-semibold">{m.booking[g]}</span><span className="text-[.95rem] text-ink-soft">{fill(m.x.slots.left, { n: ts.filter((t) => !taken.includes(t)).length })}</span></legend><div className="grid grid-cols-[repeat(auto-fill,minmax(7.25rem,1fr))] gap-2">{ts.map((t) => taken.includes(t)
      ? <span key={t} className="grid min-h-[3.25rem] place-content-center rounded-2xl bg-marble/80 text-center leading-tight text-[#6a665d]"><span className="tabular-nums line-through">{fmtTime(t, locale)}</span><span className="text-[.85rem]">{m.x.slots.taken}</span></span>
      : <button key={t} type="button" aria-pressed={value === t} data-time={t} onClick={() => onPick(t)} className={`min-h-[3.25rem] rounded-2xl text-lg tabular-nums transition-[background-color,box-shadow,scale] duration-200 active:scale-95 ${value === t ? "bg-bronze-ink font-semibold text-white shadow-[0_8px_18px_-8px_#6b5238]" : "bg-white shadow-[inset_0_0_0_1.5px_#b89a6a] hover:bg-[#f6efdf] hover:shadow-[inset_0_0_0_2px_#6b5238]"}`}>{fmtTime(t, locale)}</button>)}</div></fieldset>))}</div>;
}
