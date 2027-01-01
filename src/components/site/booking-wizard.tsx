"use client";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getAvailability, submitBooking, type BookingDone, type ErrorCode } from "@/actions/public";
import { clinic } from "@/config/clinic";
import { Icon, type IconName } from "@/components/ui/icons";
import { normalisePhone } from "@/lib/phone";
import { fmtDateLong, fmtTime, istDate } from "@/lib/time";
import { fill, type Locale, type Messages } from "@/i18n";
import { errText, Field } from "./form-bits";
import { Calendar, Times, useSlots } from "./slot-picker";

const details = z.object({
  name: z.string().trim().min(2, "name").max(120, "tooLong").regex(/^[\p{L}\p{M}][\p{L}\p{M}\p{Zs}.'’-]*$/u, "name"),
  phone: z.string().refine((v) => !!normalisePhone(v), "phone"),
  email: z.union([z.literal(""), z.email("email")]),
  note: z.string().max(300, "tooLong"),
});
type Details = z.infer<typeof details>;
type T = { id: string; slug: string; name: string; duration: number };
type D = { id: string; name: string; qualification: string | null };

/** What has been chosen and typed so far, kept in memory only. It survives moving around the site or switching language, and is gone when the tab closes. */
type Draft = { at: number; tId: string; dId: string; date: string; time: string; step: number; form: Details };
let draft: Draft | null = null;
const fresh = () => (draft && Date.now() - draft.at < 30 * 6e4 ? draft : null);

/** The first free time on each of the next few open days. */
type Early = { date: string; time: string }[];
function useEarliest(doctorIds: string, treatmentId: string, version: number) {
  const key = `${doctorIds}|${treatmentId}|${version}`, [got, set] = useState<{ key: string; by: Record<string, Early> }>({ key: "", by: {} });
  useEffect(() => {
    if (!doctorIds || !treatmentId) return; let live = true;
    Promise.all(doctorIds.split(",").map(async (id) => { const r = await getAvailability(id, treatmentId, istDate(), 28).catch(() => null); return [id, r?.ok ? Object.entries(r.slots).filter(([, t]) => t.length).slice(0, 3).map(([date, t]) => ({ date, time: t[0] })) : null] as const; }))
      .then((x) => { if (live) set({ key, by: Object.fromEntries(x.filter(([, v]) => v)) as Record<string, Early> }); });
    return () => { live = false; };
  }, [key, doctorIds, treatmentId]);
  return got.key === key ? got.by : null;
}

export function BookingWizard({ m, locale, treatments, doctors, initial, autoConfirm, maxDate, address, map }: { map?: React.ReactNode; m: Messages; locale: Locale; treatments: T[]; doctors: D[]; initial?: string; autoConfirm: boolean; maxDate: string; address: string }) {
  const b = m.booking;
  const asked = treatments.find((t) => t.slug === initial)?.id ?? "";
  const [kept] = useState(() => { const k = fresh(); return k && (!asked || asked === k.tId) && treatments.some((t) => t.id === k.tId) ? k : null; });
  const [tId, setT] = useState(kept?.tId ?? asked), [dId, setD] = useState(kept?.dId ?? "");
  const [date, setDate] = useState(kept?.date ?? ""), [time, setTime] = useState(kept?.time ?? "");
  const [step, setStep] = useState(kept?.step ?? (asked ? 1 : 0)), [dir, setDir] = useState(1);
  const [agree, setAgree] = useState({ privacy: false, whatsapp: false, sms: false, emailConsent: false });
  const [err, setErr] = useState<ErrorCode | "">(""), [version, bump] = useState(0);
  const [done, setDone] = useState<BookingDone | null>(null);
  const [busy, go] = useTransition();
  const key = useRef(""), head = useRef<HTMLHeadingElement>(null), moved = useRef(false), top = useRef<HTMLDivElement>(null);
  const form = useForm<Details>({ resolver: zodResolver(details), defaultValues: kept?.form ?? { name: "", phone: "", email: "", note: "" } });
  const s = useSlots(dId, tId, version), early = useEarliest(step === 1 ? doctors.map((x) => x.id).join() : step === 2 ? dId : "", tId, version), sl = m.x.slots;
  // Saved as it is typed: when the language changes, the new page opens before this one closes.
  useEffect(() => form.subscribe({ formState: { values: true }, callback: ({ values }) => { if (draft) draft.form = { ...values }; } }), [form]);
  useEffect(() => { draft = done || !tId ? null : { at: Date.now(), tId, dId, date, time, step: Math.min(step, 4), form: form.getValues() }; }, [tId, dId, date, time, step, done, form]);
  const t = treatments.find((x) => x.id === tId), d = doctors.find((x) => x.id === dId);

  const to = (n: number) => { setDir(n > step ? 1 : -1); setErr(""); moved.current = true; setStep(n); };
  useEffect(() => { if (moved.current) { head.current?.focus({ preventScroll: true }); const r = top.current?.getBoundingClientRect(); if (r && (r.top < 84 || r.top > innerHeight * 0.5)) scrollTo({ top: scrollY + r.top - 100, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); } }, [step, done]);

  const submit = () => {
    if (!agree.privacy) return setErr("consent");
    key.current ||= crypto.randomUUID(); // the same key is reused on retry, so a lost response cannot create two bookings
    const v = form.getValues();
    go(async () => {
      const r = await submitBooking({ ...v, ...agree, privacy: true, doctorId: dId, treatmentId: tId, date, time, locale, key: key.current }).catch(() => ({ ok: false as const, error: "generic" as const }));
      if (r.ok) { setDone(r); moved.current = true; return; }
      if ("fields" in r && r.fields) { Object.entries(r.fields).forEach(([k, c]) => form.setError(k as keyof Details, { message: c })); return to(4); }
      const code = r.error ?? "generic";
      if (code !== "generic") key.current = "";
      if (code === "slot_taken" || code === "unavailable") { bump((n) => n + 1); setTime(""); to(3); }
      setErr(code);
    });
  };
  const reset = () => { draft = null; setDone(null); setT(""); setD(""); setDate(""); setTime(""); setAgree({ privacy: false, whatsapp: false, sms: false, emailConsent: false }); key.current = ""; form.reset(); setDir(-1); setStep(0); };

  if (done) return <div ref={top}><Done {...{ m, locale, done, t: t!, d: d!, date, time, address, reset, head, map }} name={form.getValues("name")} /></div>;

  const titles = [b.chooseTreatment, b.chooseDoctor, b.chooseDate, b.chooseTime, b.yourDetails, b.review];
  const choice = "flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-5 py-4 text-left text-lg transition-[background-color,border-color,box-shadow,scale] duration-200 hover:border-bronze-ink hover:shadow-[0_14px_26px_-20px_#3d2b17] active:scale-[.99]";
  const short = (x: Early[number]) => `${fmtDateLong(x.date, locale)}, ${fmtTime(x.time, locale)}`;
  const e = form.formState.errors;
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <div className="min-w-0" ref={top}>
          <nav aria-label={fill(b.stepOf, { a: step + 1, b: 6 })}>
            <p className="mb-3 flex justify-between md:hidden"><span className="text-ink-soft">{fill(b.stepOf, { a: step + 1, b: 6 })}</span><span className="font-semibold">{b.steps[step]}</span></p>
            <div className="relative h-1.5 overflow-hidden rounded-full bg-marble md:hidden"><motion.div className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-bronze-ink to-gold" initial={false} animate={{ scaleX: (step + 1) / 6 }} transition={{ type: "spring", stiffness: 130, damping: 22 }} /></div>
            <div className="relative hidden md:block">
              <div aria-hidden className="absolute left-[8.333%] right-[8.333%] top-[1.3rem] h-[3px] overflow-hidden rounded-full bg-marble"><motion.div className="h-full origin-left bg-gradient-to-r from-bronze-ink to-gold" initial={false} animate={{ scaleX: step / 5 }} transition={{ type: "spring", stiffness: 110, damping: 22 }} /></div>
              <ol className="relative grid grid-cols-6">{b.steps.map((x, i) => <li key={x}><button type="button" disabled={i >= step} aria-current={i === step ? "step" : undefined} onClick={() => to(i)} className={`group grid w-full justify-items-center gap-2 px-1 text-center leading-tight ${i === step ? "font-semibold" : i < step ? "text-bronze-ink" : "text-ink-soft"}`}>
                <motion.span initial={false} animate={{ scale: i === step ? 1.1 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className={`grid size-11 place-items-center rounded-full border-2 transition-colors duration-300 ${i < step ? "border-bronze-ink bg-bronze-ink text-white" : i === step ? "border-gold bg-white text-bronze-ink shadow-[0_0_0_5px_#b89a6a33]" : "border-[#cfcabd] bg-white-warm"}`}>
                  {i < step ? <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden><motion.path d="M5 12.500l4.500 4.500L19 7.500" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.12 }} /></svg> : <Icon name={STEP_ICON[i]} />}</motion.span>
                <span className={i < step ? "underline-offset-4 group-hover:underline" : ""}>{x}</span></button></li>)}</ol></div>
          </nav>
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={step} initial={{ opacity: 0, x: dir * 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -12 }} transition={{ duration: 0.16 }} className="pt-8 md:pt-11">
              {(t || date) && <p className="mb-6 flex flex-wrap gap-2 lg:hidden">{[t?.name, d?.name, date && `${fmtDateLong(date, locale)}${time ? `, ${fmtTime(time, locale)}` : ""}`].filter(Boolean).map((x) => <span key={x as string} className="rounded-full bg-marble px-3.5 py-1">{x}</span>)}</p>}
              <h2 ref={head} tabIndex={-1} className="mb-6 text-4xl !outline-none">{titles[step]}</h2>
              {err && step !== 5 && <p role="alert" className="err mb-5">{errText(m, err)}</p>}
              {step === 0 && <><p className="mb-4 text-ink-soft">{b.consultation}</p><ul className="grid gap-3">{treatments.map((x) => <li key={x.id}><button type="button" className={`${choice} ${x.id === tId ? "border-bronze-ink" : "border-rule"}`} onClick={() => { if (x.id !== tId) { setDate(""); setTime(""); } setT(x.id); to(1); }}><span className="font-semibold">{x.name}</span><span className="shrink-0 text-ink-soft">{fill(m.common.minutes, { n: x.duration })}</span></button></li>)}</ul></>}
              {step === 1 && <ul className="grid gap-3">{doctors.map((x) => <li key={x.id}><button type="button" className={`${choice} ${x.id === dId ? "border-bronze-ink" : "border-rule"}`} onClick={() => { if (x.id !== dId) { setDate(""); setTime(""); } setD(x.id); to(2); }}><span><span className="block font-semibold">{x.name}</span><span className="text-ink-soft">{x.qualification}</span><span className="mt-1 block min-h-[1.65em] text-[1.02rem] text-sage-ink">{early && (early[x.id]?.length ? fill(sl.next, { when: short(early[x.id][0]) }) : early[x.id] ? sl.none : "")}</span></span><Icon name="right" className="shrink-0 text-bronze" /></button></li>)}</ul>}
              {step === 2 && !!early?.[dId]?.length && <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6"><h3 className="mb-2.5 font-body text-[1.05rem] !font-semibold">{sl.soon}</h3><div className="flex flex-wrap gap-2">{early[dId].map((x) => <button key={x.date} type="button" data-early={x.date} onClick={() => { setDate(x.date); setTime(x.time); to(4); }} className="min-h-12 rounded-2xl border border-sage bg-[#eef2ee] px-4 py-2 font-semibold text-[#33463c] transition-colors hover:bg-[#dfe8e1]">{short(x)}</button>)}</div></motion.section>}
              {step === 2 && <Calendar m={m} locale={locale} s={s} value={date} maxDate={maxDate} onPick={(x) => { setDate(x); setTime(""); to(3); }} />}
              {step === 3 && <><p className="mb-5 text-lg">{date && fmtDateLong(date, locale)}</p><Times m={m} locale={locale} times={s.slots[date] ?? []} taken={s.taken[date]} loading={s.loading} value={time} onPick={(x) => { setTime(x); to(4); }} /></>}
              {step === 4 && <form noValidate className="grid max-w-xl gap-5" onSubmit={(ev) => form.handleSubmit(() => to(5))(ev)}>
                <Field id="bk-name" label={m.fields.name} error={errText(m, e.name?.message)}>{(a) => <input {...a} autoComplete="name" {...form.register("name")} />}</Field>
                <Field id="bk-phone" label={m.fields.phone} hint={m.fields.phoneHint} error={errText(m, e.phone?.message)}>{(a) => <input {...a} type="tel" inputMode="tel" autoComplete="tel" {...form.register("phone")} />}</Field>
                <Field id="bk-email" label={m.fields.email} optional={m.common.optional} error={errText(m, e.email?.message)}>{(a) => <input {...a} type="email" autoComplete="email" {...form.register("email")} />}</Field>
                <Field id="bk-note" label={m.fields.note} optional={m.common.optional} hint={m.fields.noteHint} error={errText(m, e.note?.message)}>{(a) => <textarea {...a} rows={3} maxLength={300} {...form.register("note")} />}</Field>
                <button className="btn btn-metal justify-self-start">{m.common.continue}</button>
              </form>}
              {step === 5 && <div className="max-w-2xl">
                <dl className="divide-y divide-rule border-y border-rule text-lg">{([[b.summary.treatment, t?.name, 0], [b.summary.doctor, d?.name, 1], [b.summary.when, `${date && fmtDateLong(date, locale)}, ${time && fmtTime(time, locale)}`, 2], [b.summary.patient, form.getValues("name"), 4], [b.summary.phone, form.getValues("phone"), 4], ...(form.getValues("email") ? [[m.fields.email, form.getValues("email"), 4]] : [])] as [string, string, number][]).map(([k, v, n]) => <div key={k} className="grid grid-cols-[1fr_auto] gap-x-4 py-3 sm:grid-cols-[9rem_1fr_auto]"><dt className="text-ink-soft max-sm:col-span-2">{k}</dt><dd className="min-w-0 break-words font-semibold">{v}</dd><dd><button type="button" className="link" aria-label={`${b.change}: ${k}`} onClick={() => to(n)}>{b.change}</button></dd></div>)}</dl>
                <div className="mt-7 grid gap-4">
                  <label className="check"><input type="checkbox" checked={agree.privacy} aria-invalid={err === "consent" || undefined} aria-describedby={err ? "bk-err" : undefined} onChange={(x) => { setAgree({ ...agree, privacy: x.target.checked }); setErr(""); }} /><span>{b.consentPrivacy} <Link className="link" href={`/${locale}/privacy`} target="_blank">{b.privacyLink}</Link></span></label>
                  {([["whatsapp", b.consentWhatsapp], ["sms", b.consentSms], ...(form.getValues("email") ? [["emailConsent", b.consentEmail]] : [])] as ["whatsapp" | "sms" | "emailConsent", string][]).map(([k, l]) => <label key={k} className="check"><input type="checkbox" checked={agree[k]} onChange={(x) => setAgree({ ...agree, [k]: x.target.checked })} /><span>{l} <span className="text-ink-soft">({m.common.optional})</span></span></label>)}
                </div>
                {err && <p id="bk-err" role="alert" className="err mt-5">{errText(m, err)}</p>}
                <button type="button" className="btn btn-metal mt-7 text-lg" disabled={busy} onClick={submit}>{busy ? b.submitting : autoConfirm ? b.submitAuto : b.submit}</button>
              </div>}
              {step > 0 && <p className="mt-7"><button type="button" className="btn btn-quiet -ml-3" disabled={busy} onClick={() => to(step - 1)}><Icon name="left" />{m.common.back}</button></p>}
            </motion.div>
          </AnimatePresence>
        </div>
        <aside className="marble sticky top-28 self-start overflow-hidden rounded-[1.75rem] border border-rule max-lg:hidden" aria-label={sl.soFar}>
          <div aria-hidden className="h-1.5 bg-gradient-to-r from-bronze-ink via-gold to-bronze-ink" />
          <div className="p-7"><h2 className="text-2xl">{sl.soFar}</h2>
            {!t && <p className="mt-3 text-ink-soft">{sl.empty}</p>}
            <dl className="mt-5 space-y-5"><AnimatePresence initial={false}>{([["tooth", b.summary.treatment, t?.name, t && fill(sl.minutes, { n: t.duration })], ["user", b.summary.doctor, d?.name, d?.qualification], ["calendar", b.summary.when, date && fmtDateLong(date, locale), time && fmtTime(time, locale)], ["pin", b.summary.where, t && address, ""]] as [IconName, string, string, string][]).filter(([, , v]) => v).map(([i, k, v, n]) => <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-[1.75rem_1fr] gap-x-3"><dt className="contents"><Icon name={i} className="mt-0.5 text-bronze" /><span className="text-ink-soft">{k}</span></dt><dd className="col-start-2 text-lg font-semibold leading-snug">{v}{n && <span className="block text-[1rem] font-normal">{n}</span>}</dd></motion.div>)}</AnimatePresence></dl></div>
        </aside>
      </div>
    </MotionConfig>
  );
}

const STEP_ICON: IconName[] = ["tooth", "user", "calendar", "clock", "chat", "file"];

/** Where the booking stands. A pending request is never drawn as confirmed. */
export function Track({ m, status, when }: { m: Messages; status: string; when: string }) {
  const a = m.x.after, ok = ["confirmed", "checked_in", "completed"].includes(status), seen = ["checked_in", "completed"].includes(status);
  const rows = [{ t: a.received, d: a.receivedText, s: "done" }, { t: a.confirm, d: ok ? a.confirmDone : a.confirmText, s: ok ? "done" : "now" }, { t: a.visit, d: when, s: seen ? "done" : ok ? "now" : "later" }];
  return <ol>{rows.map((r, i) => <li key={r.t} className="relative grid grid-cols-[2.5rem_1fr] gap-x-4 pb-7 last:pb-0" aria-current={r.s === "now" ? "step" : undefined}>
    {i < 2 && <span aria-hidden className={`absolute bottom-0 left-[1.17rem] top-10 w-[3px] rounded-full ${r.s === "done" ? "bg-bronze-ink" : "bg-[#d8d4ca]"}`} />}
    <span aria-hidden className={`grid size-10 place-items-center rounded-full border-2 ${r.s === "done" ? "border-bronze-ink bg-bronze-ink text-white" : r.s === "now" ? "border-gold bg-white text-bronze-ink shadow-[0_0_0_5px_#b89a6a33]" : "border-[#cfcabd] bg-white text-ink-soft"}`}><Icon name={r.s === "done" ? "check" : i === 1 ? "clock" : "calendar"} size={20} /></span>
    <div><p className={`pt-1.5 text-lg leading-tight ${r.s === "later" ? "" : "font-semibold"}`}>{r.t}</p><p className="mt-1 text-ink-soft">{r.d}</p></div></li>)}</ol>;
}

function Done({ m, locale, done, t, d, date, time, name, address, reset, head, map }: { m: Messages; locale: Locale; done: BookingDone; t: T; d: D; date: string; time: string; name: string; address: string; reset: () => void; head: React.RefObject<HTMLHeadingElement | null>; map?: React.ReactNode }) {
  const b = m.booking, a = m.x.after, ok = done.status === "confirmed", when = `${fmtDateLong(date, locale)}, ${fmtTime(time, locale)}`, [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(done.reference); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the reference stays on screen to copy by hand */ } };
  return (
    <MotionConfig reducedMotion="user"><div data-status={done.status}>
      <section className="stone relative overflow-hidden rounded-[2rem] px-6 py-10 md:px-12 md:py-12">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_80%_at_15%_0%,#8a684455,transparent_70%)]" />
        <div className="relative grid items-center gap-x-12 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
          <div className="grid gap-x-7 gap-y-4 sm:grid-cols-[auto_1fr]">
            <svg viewBox="0 0 64 64" className="size-20 overflow-visible md:size-24" fill="none" aria-hidden>
              <motion.path d="M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56" stroke="#c9a46c" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeInOut" }} />
              {ok && <motion.circle cx="32" cy="32" r="28" stroke="#c9a46c" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.14, opacity: 0 }} transition={{ delay: 0.85, duration: 0.7 }} />}
              <motion.path d={ok ? "M20 33l8.500 8.500L45 24" : "M32 18v15l10 6"} stroke="#f2e3c6" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.4, ease: "easeOut" }} /></svg>
            <div><h2 ref={head} tabIndex={-1} className="text-[clamp(2.2rem,4.500vw,3.400rem)] !outline-none">{ok ? b.confirmedTitle : b.pendingTitle}</h2><p className="mt-2 text-xl text-[#d3cec2]">{ok ? b.confirmedText : b.pendingText}</p></div>
          </div>
          <div className="rounded-3xl border border-white/20 bg-white/7 p-6 backdrop-blur-sm"><p className="text-[#d3cec2]">{b.reference}</p><p className="font-display text-[2.3rem] leading-tight tracking-wide" data-testid="reference">{done.reference}</p><button type="button" onClick={copy} className="mt-2 inline-flex min-h-10 items-center gap-2 font-semibold text-[#e3c999] underline underline-offset-4"><Icon name={copied ? "check" : "copy"} size={19} /><span aria-live="polite">{copied ? a.copied : a.copy}</span></button><p className="mt-2 text-[#d3cec2]">{b.keepRef}</p></div>
        </div>
      </section>
      <div className="mt-7 flex flex-wrap gap-3"><a className="btn btn-metal" href={done.pdf}><Icon name="download" />{b.downloadPdf}</a><a className="btn btn-line" href={clinic.google.directionsUrl} target="_blank" rel="noopener"><Icon name="pin" />{m.common.directions}</a><Link className="btn btn-line" href={`/${locale}/appointment-status?ref=${done.reference}`}>{b.manage}</Link><button type="button" className="btn btn-quiet" onClick={reset}>{b.another}</button></div>
      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_1fr_21rem] lg:gap-14">
        <section><h3 className="mb-6 text-2xl">{a.title}</h3><Track m={m} status={done.status} when={when} /></section>
        <section><h3 className="mb-3 text-2xl">{a.yours}</h3><dl className="divide-y divide-rule border-y border-rule text-lg">{[[b.summary.treatment, t.name], [b.summary.doctor, d.name], [b.summary.when, when], [b.summary.patient, name], [b.summary.where, address]].map(([k, v]) => <div key={k} className="py-3"><dt className="text-[1rem] text-ink-soft">{k}</dt><dd className="break-words font-semibold leading-snug">{v}</dd></div>)}</dl></section>
        {done.message && <section><h3 className="mb-4 text-2xl">{a.message}</h3><WhatsAppPreview text={done.message} note={b.simulated} /></section>}
      </div>
      {map && <section className="mt-14"><h3 className="mb-4 text-2xl">{a.where}</h3><div className="h-96">{map}</div></section>}
    </div></MotionConfig>
  );
}
export function WhatsAppPreview({ text, note }: { text: string; note: string }) {
  return <motion.figure className="self-start" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.4 }}>
    <div className="overflow-hidden rounded-[2rem] border-[6px] border-ink bg-[#e9e3d8]"><p className="bg-sage-ink px-5 py-3 font-semibold text-white">Smile Plus Dental Clinic</p><div className="min-h-64 p-4"><p className="w-[92%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 leading-relaxed shadow-sm">{text}</p></div></div>
    <figcaption className="mt-3 text-center font-semibold text-bronze-ink">{note}</figcaption></motion.figure>;
}
