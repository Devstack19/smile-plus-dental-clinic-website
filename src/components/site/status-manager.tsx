"use client";
import { useRef, useState, useTransition } from "react";
import { changeAppointment, findAppointment, type ErrorCode, type Found } from "@/actions/public";
import { clinic } from "@/config/clinic";
import { Icon } from "@/components/ui/icons";
import { fmtDateLong, fmtDateTime, fmtTime } from "@/lib/time";
import { pick, type Locale, type Messages } from "@/i18n";
import { Track } from "./booking-wizard";
import { errText, Field } from "./form-bits";
import { Calendar, Times, useSlots } from "./slot-picker";

export function StatusPill({ status, m }: { status: string; m: Messages }) {
  const c: Record<string, string> = { pending: "bg-[#f3e6c8] text-[#5d4312]", confirmed: "bg-[#dfe9e2] text-[#2f4a3c]", checked_in: "bg-[#dfe9e2] text-[#2f4a3c]", completed: "bg-marble text-ink", cancelled: "bg-[#f3dfda] text-[#7c2b1d]", no_show: "bg-[#f3dfda] text-[#7c2b1d]" };
  return <span className={`inline-block rounded-full px-4 py-1 font-semibold ${c[status]}`} data-status={status}>{m.status.labels[status as "pending"]}</span>;
}

/** Calendar and times for moving one appointment. Shared with the patient portal. */
export function MovePicker({ m, locale, doctorId, treatmentId, maxDate, busy, version, onMove }: { m: Messages; locale: Locale; doctorId: string; treatmentId: string; maxDate: string; busy: boolean; version: number; onMove: (date: string, time: string) => void }) {
  const s = useSlots(doctorId, treatmentId, version), [date, setDate] = useState(""), [time, setTime] = useState("");
  return <div className="grid gap-8"><Calendar m={m} locale={locale} s={s} value={date} maxDate={maxDate} onPick={(d) => { setDate(d); setTime(""); }} />
    {date && <div><p className="mb-4 text-lg font-semibold">{fmtDateLong(date, locale)}</p><Times m={m} locale={locale} times={s.slots[date] ?? []} taken={s.taken[date]} loading={s.loading} value={time} onPick={setTime} /></div>}
    {time && <button type="button" className="btn btn-metal justify-self-start" disabled={busy} onClick={() => onMove(date, time)}>{m.status.moveTo}</button>}</div>;
}
export function CancelDialog({ m, busy, onCancel, triggerClass = "btn btn-line" }: { m: Messages; busy: boolean; onCancel: (reason: string) => void; triggerClass?: string }) {
  const ref = useRef<HTMLDialogElement>(null), [reason, setReason] = useState("");
  return <><button type="button" className={triggerClass} onClick={() => ref.current?.showModal()}>{m.status.cancel}</button>
    <dialog ref={ref} aria-labelledby="cx-t" className="m-auto w-[min(92vw,30rem)] rounded-3xl bg-white-warm p-7 backdrop:bg-ink/50"><h2 id="cx-t" className="text-3xl">{m.status.cancelConfirm}</h2><p className="mt-2">{m.status.cancelText}</p>
      <div className="mt-5"><Field id="cx-r" label={m.status.reason} optional={m.common.optional}>{(a) => <input {...a} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />}</Field></div>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn btn-danger" disabled={busy} onClick={() => { ref.current?.close(); onCancel(reason); }}>{m.status.cancel}</button><button type="button" className="btn btn-line" onClick={() => ref.current?.close()}>{m.status.keep}</button></div></dialog></>;
}

export function StatusManager({ m, locale, initialRef, maxDate, noticeHours }: { m: Messages; locale: Locale; initialRef: string; maxDate: string; noticeHours: number }) {
  const s = m.status;
  const [cred, setCred] = useState({ ref: initialRef, phone: "" }), [a, setA] = useState<Found | null | undefined>();
  const [err, setErr] = useState<ErrorCode | "">(""), [msg, setMsg] = useState(""), [move, setMove] = useState(false), [v, bump] = useState(0);
  const [now, setNow] = useState(0);
  const [busy, go] = useTransition();
  const load = async () => { const r = await findAppointment(cred.ref, cred.phone).catch(() => ({ ok: false as const, error: "generic" as const })); setNow(Date.now()); if (r.ok) setA(r.appointment); else { setA(undefined); setErr(r.error ?? "generic"); } };
  const change = (to: Parameters<typeof changeAppointment>[2], ok: string) => go(async () => { setErr(""); setMsg(""); const r = await changeAppointment(cred.ref, cred.phone, to).catch(() => ({ ok: false as const, error: "generic" as const })); if (r.ok) { setMsg(ok); setMove(false); } else { setErr(r.error ?? "generic"); bump((n) => n + 1); } const keep = r.ok ? "" : r.error; await load(); if (keep) setErr(keep); });
  const open = a && ["pending", "confirmed"].includes(a.status), late = a && new Date(a.starts_at).getTime() - now < noticeHours * 36e5;
  return (
    <div className="grid gap-12 lg:grid-cols-[22rem_1fr] lg:gap-16">
      <form className="grid gap-5 self-start" onSubmit={(e) => { e.preventDefault(); setErr(""); setMsg(""); setMove(false); go(load); }}>
        <Field id="st-ref" label={m.fields.reference} hint={m.fields.referenceHint}>{(x) => <input {...x} required value={cred.ref} autoCapitalize="characters" autoComplete="off" onChange={(e) => setCred({ ...cred, ref: e.target.value })} />}</Field>
        <Field id="st-phone" label={m.fields.phone}>{(x) => <input {...x} required type="tel" autoComplete="tel" value={cred.phone} onChange={(e) => setCred({ ...cred, phone: e.target.value })} />}</Field>
        <button className="btn btn-metal justify-self-start" disabled={busy}>{s.find}</button>
      </form>
      <div aria-live="polite" aria-busy={busy}>
        {msg && <p className="mb-6 flex gap-3 rounded-2xl bg-[#e3ebe5] px-5 py-3.5 font-semibold"><Icon name="check" />{msg}</p>}
        {err && <p role="alert" className="err mb-6">{errText(m, err)}</p>}
        {a === null && <p className="text-lg">{s.notFound}</p>}
        {a && <article><StatusPill status={a.status} m={m} /><h2 className="mt-4 text-4xl">{fmtDateLong(new Date(a.starts_at), locale)}</h2><p className="mt-1 font-display text-3xl text-bronze-ink">{fmtTime(new Date(a.starts_at), locale)}</p><p className="mt-3 text-lg">{pick(a, "name", locale)}, {a.doctor}</p><p className="text-ink-soft">{a.reference}</p>
          <div className="mt-6 flex flex-wrap gap-3">{open && !late && <><button type="button" className="btn btn-line" aria-expanded={move} onClick={() => setMove(!move)}>{s.reschedule}</button><CancelDialog m={m} busy={busy} onCancel={(reason) => change({ cancel: true, reason }, s.cancelled)} /></>}<a className="btn btn-line" href={a.pdf}><Icon name="download" />{m.booking.downloadPdf}</a><a className="btn btn-line" href={clinic.google.directionsUrl} target="_blank" rel="noopener"><Icon name="pin" />{m.common.directions}</a></div>
          {open && late && <p className="mt-5">{s.tooLate}</p>}
          {open && move && <section className="mt-9"><h3 className="mb-5 text-2xl">{s.pickNew}</h3><MovePicker m={m} locale={locale} doctorId={a.doctor_id} treatmentId={a.treatment_id} maxDate={maxDate} busy={busy} version={v} onMove={(date, time) => change({ date, time }, s.rescheduled)} /></section>}
          {open && <section className="mt-10"><h3 className="mb-5 text-2xl">{m.x.after.title}</h3><Track m={m} status={a.status} when={`${fmtDateLong(new Date(a.starts_at), locale)}, ${fmtTime(new Date(a.starts_at), locale)}`} /></section>}
          <section className="mt-10"><h3 className="text-2xl">{s.history}</h3><ol className="mt-3 border-l-2 border-gold pl-5">{a.events.map((e, i) => <li key={i} className="py-1.5"><span lang="en" className="first-letter:uppercase inline-block">{e.event}</span> <span className="text-ink-soft">{fmtDateTime(new Date(e.created_at), locale)}</span></li>)}</ol></section></article>}
      </div>
    </div>
  );
}
