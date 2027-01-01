"use client";
import { useEffect, useRef, useState } from "react";
import { getAvailability } from "@/actions/public";
import { Icon } from "@/components/ui/icons";
import type { Locale, Messages } from "@/i18n";
import { addDays, fmtDateLong, fmtTime, fromIst, istDate, weekdayName, weekdayOf } from "@/lib/time";

type Load = (from: string, days: number) => Promise<{ ok: true; slots: Record<string, string[]> } | { ok: false; error?: string }>;
type Common = { m: Messages; locale: Locale };
const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
const nextMonth = (d: string) => monthStart(addDays(monthStart(d), 32));
const TAG = { en: "en-IN", gu: "gu-IN", hi: "hi-IN" };

/** Loads the real free times for one month and keeps them fresh when the month changes or `version` is bumped. */
export function useSlots(doctorId: string, treatmentId: string, version = 0, load?: Load) {
  const [month, setMonth] = useState(() => monthStart(istDate()));
  const [data, setData] = useState<{ key: string; slots: Record<string, string[]>; error?: string } | null>(null);
  const key = `${doctorId}|${treatmentId}|${month}|${version}`;
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });
  useEffect(() => {
    if (!doctorId || !treatmentId) return;
    let live = true;
    const today = istDate(), from = month < today ? today : month, end = addDays(nextMonth(month), -1);
    const days = Math.round((Date.parse(end) - Date.parse(from)) / 864e5) + 1;
    (loader.current ? loader.current(from, days) : getAvailability(doctorId, treatmentId, from, days))
      .then((r) => { if (live) setData(r.ok ? { key, slots: r.slots } : { key, slots: {}, error: r.error ?? "generic" }); })
      .catch(() => { if (live) setData({ key, slots: {}, error: "generic" }); });
    return () => { live = false; };
  }, [key, doctorId, treatmentId, month]);
  const ready = data?.key === key;
  return { month, setMonth, slots: ready ? data.slots : {}, loading: !ready, error: ready ? data.error : undefined };
}

export function Calendar({ m, locale, s, value, onPick, maxDate }: Common & { s: ReturnType<typeof useSlots>; value: string; onPick: (d: string) => void; maxDate: string }) {
  const first = weekdayOf(s.month), count = Math.round((Date.parse(nextMonth(s.month)) - Date.parse(s.month)) / 864e5);
  const title = new Intl.DateTimeFormat(`${TAG[locale]}-u-nu-latn`, { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(fromIst(s.month, "12:00"));
  const any = Object.values(s.slots).some((x) => x.length);
  return (
    <div className="max-w-xl">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn btn-quiet !px-3" aria-label={m.booking.prevMonth} disabled={s.month <= monthStart(istDate())} onClick={() => s.setMonth(monthStart(addDays(s.month, -2)))}><Icon name="left" /></button>
        <p className="font-display text-2xl" aria-live="polite">{title}</p>
        <button type="button" className="btn btn-quiet !px-3" aria-label={m.booking.nextMonth} disabled={nextMonth(s.month) > maxDate} onClick={() => s.setMonth(nextMonth(s.month))}><Icon name="right" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center" aria-busy={s.loading}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => <span key={d} className="pb-1 text-[.95rem] text-ink-soft">{weekdayName(d, locale, "short")}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(s.month, i), free = !!s.slots[d]?.length, on = value === d;
          return <button key={d} type="button" disabled={!free} aria-pressed={on} aria-label={fmtDateLong(d, locale)} data-date={d} style={i ? undefined : { gridColumnStart: first + 1 }} onClick={() => onPick(d)}
            className={`grid aspect-square max-h-14 w-full place-items-center rounded-full text-lg tabular-nums transition-colors ${on ? "bg-bronze-ink font-semibold text-white" : free ? "border border-gold bg-white font-semibold hover:bg-[#f6efdf]" : `text-[#77736a] ${s.loading ? "animate-pulse bg-marble/60" : ""}`}`}>{i + 1}</button>;
        })}
      </div>
      {!s.loading && s.error && <p role="alert" className="err mt-4">{m.errors[s.error as "rate"] ?? m.errors.generic}</p>}
      {!s.loading && !s.error && !any && <p className="mt-4" role="status">{m.booking.noDays}</p>}
      <p className="hint mt-4">{m.booking.clinicTz}</p>
    </div>
  );
}

export function Times({ m, locale, times, value, onPick, loading }: Common & { times: string[]; value: string; onPick: (t: string) => void; loading?: boolean }) {
  if (loading) return <p role="status">{m.common.loading}</p>;
  if (!times.length) return <p role="status" className="text-lg">{m.booking.noSlots}</p>;
  const groups = [["morning", times.filter((t) => t < "12:00")], ["afternoon", times.filter((t) => t >= "12:00" && t < "17:00")], ["evening", times.filter((t) => t >= "17:00")]] as const;
  return <div className="space-y-6">{groups.filter(([, t]) => t.length).map(([g, ts]) => (
    <fieldset key={g}><legend className="mb-2 font-semibold">{m.booking[g]}</legend><div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">{ts.map((t) => (
      <button key={t} type="button" aria-pressed={value === t} data-time={t} onClick={() => onPick(t)} className={`min-h-12 rounded-xl border text-lg tabular-nums transition-colors ${value === t ? "border-bronze-ink bg-bronze-ink font-semibold text-white" : "border-[#a39d8f] bg-white hover:border-bronze-ink hover:bg-[#f6efdf]"}`}>{fmtTime(t, locale)}</button>))}</div></fieldset>))}</div>;
}
