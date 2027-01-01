"use client";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { submitBooking, type BookingDone, type ErrorCode } from "@/actions/public";
import { clinic } from "@/config/clinic";
import { Icon } from "@/components/ui/icons";
import { normalisePhone } from "@/lib/phone";
import { fmtDateLong, fmtTime } from "@/lib/time";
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

export function BookingWizard({ m, locale, treatments, doctors, initial, autoConfirm, maxDate, address }: { m: Messages; locale: Locale; treatments: T[]; doctors: D[]; initial?: string; autoConfirm: boolean; maxDate: string; address: string }) {
  const b = m.booking;
  const [tId, setT] = useState(() => treatments.find((t) => t.slug === initial)?.id ?? "");
  const [dId, setD] = useState("");
  const [date, setDate] = useState(""), [time, setTime] = useState("");
  const [step, setStep] = useState(tId ? 1 : 0), [dir, setDir] = useState(1);
  const [agree, setAgree] = useState({ privacy: false, whatsapp: false, sms: false, emailConsent: false });
  const [err, setErr] = useState<ErrorCode | "">(""), [version, bump] = useState(0);
  const [done, setDone] = useState<BookingDone | null>(null);
  const [busy, go] = useTransition();
  const key = useRef(""), head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  const form = useForm<Details>({ resolver: zodResolver(details), defaultValues: { name: "", phone: "", email: "", note: "" } });
  const s = useSlots(dId, tId, version);
  const t = treatments.find((x) => x.id === tId), d = doctors.find((x) => x.id === dId);

  const to = (n: number) => { setDir(n > step ? 1 : -1); setErr(""); moved.current = true; setStep(n); };
  useEffect(() => { if (moved.current) { head.current?.focus({ preventScroll: true }); head.current?.scrollIntoView({ block: "nearest" }); } }, [step, done]);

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
  const reset = () => { setDone(null); setT(""); setD(""); setDate(""); setTime(""); setAgree({ privacy: false, whatsapp: false, sms: false, emailConsent: false }); key.current = ""; form.reset(); setDir(-1); setStep(0); };

  if (done) return <Done {...{ m, locale, done, t: t!, d: d!, date, time, address, reset, head }} name={form.getValues("name")} />;

  const titles = [b.chooseTreatment, b.chooseDoctor, b.chooseDate, b.chooseTime, b.yourDetails, b.review];
  const choice = "flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-5 py-4 text-left text-lg transition-colors hover:border-bronze-ink hover:bg-[#f6efdf]";
  const e = form.formState.errors;
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <div className="min-w-0">
          <nav aria-label={fill(b.stepOf, { a: step + 1, b: 6 })}>
            <p className="mb-2 flex justify-between text-ink-soft"><span>{fill(b.stepOf, { a: step + 1, b: 6 })}</span><span className="font-semibold text-ink md:hidden">{b.steps[step]}</span></p>
            <div className="relative h-1 overflow-hidden rounded-full bg-marble"><motion.div className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-bronze-ink to-gold" initial={false} animate={{ scaleX: (step + 1) / 6 }} transition={{ type: "spring", stiffness: 130, damping: 22 }} /></div>
            <ol className="mt-2 hidden grid-cols-6 md:grid">{b.steps.map((x, i) => <li key={x}><button type="button" disabled={i >= step} aria-current={i === step ? "step" : undefined} onClick={() => to(i)} className={`py-1 text-left ${i === step ? "font-semibold" : i < step ? "text-bronze-ink underline underline-offset-4" : "text-ink-soft"}`}>{x}</button></li>)}</ol>
          </nav>
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={step} initial={{ opacity: 0, x: dir * 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -12 }} transition={{ duration: 0.16 }} className="pt-9">
              <h2 ref={head} tabIndex={-1} className="mb-6 text-4xl !outline-none">{titles[step]}</h2>
              {err && step !== 5 && <p role="alert" className="err mb-5">{errText(m, err)}</p>}
              {step === 0 && <><p className="mb-4 text-ink-soft">{b.consultation}</p><ul className="grid gap-3">{treatments.map((x) => <li key={x.id}><button type="button" className={`${choice} ${x.id === tId ? "border-bronze-ink" : "border-rule"}`} onClick={() => { if (x.id !== tId) { setDate(""); setTime(""); } setT(x.id); to(1); }}><span className="font-semibold">{x.name}</span><span className="shrink-0 text-ink-soft">{fill(m.common.minutes, { n: x.duration })}</span></button></li>)}</ul></>}
              {step === 1 && <ul className="grid gap-3">{doctors.map((x) => <li key={x.id}><button type="button" className={`${choice} ${x.id === dId ? "border-bronze-ink" : "border-rule"}`} onClick={() => { if (x.id !== dId) { setDate(""); setTime(""); } setD(x.id); to(2); }}><span><span className="block font-semibold">{x.name}</span><span className="text-ink-soft">{x.qualification}</span></span><Icon name="right" className="text-bronze" /></button></li>)}</ul>}
              {step === 2 && <Calendar m={m} locale={locale} s={s} value={date} maxDate={maxDate} onPick={(x) => { setDate(x); setTime(""); to(3); }} />}
              {step === 3 && <><p className="mb-5 text-lg">{date && fmtDateLong(date, locale)}</p><Times m={m} locale={locale} times={s.slots[date] ?? []} loading={s.loading} value={time} onPick={(x) => { setTime(x); to(4); }} /></>}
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
        <aside className="self-start rounded-3xl bg-marble p-7 max-lg:hidden" aria-label={b.review}>
          <dl className="space-y-5">{[[b.summary.treatment, t?.name], [b.summary.doctor, d?.name], [b.summary.when, date && `${fmtDateLong(date, locale)}${time ? `, ${fmtTime(time, locale)}` : ""}`], [b.summary.where, address]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-ink-soft">{k}</dt><dd className="text-lg font-semibold leading-snug">{v}</dd></div>)}</dl>
        </aside>
      </div>
    </MotionConfig>
  );
}

function Done({ m, locale, done, t, d, date, time, name, address, reset, head }: { m: Messages; locale: Locale; done: BookingDone; t: T; d: D; date: string; time: string; name: string; address: string; reset: () => void; head: React.RefObject<HTMLHeadingElement | null> }) {
  const b = m.booking, ok = done.status === "confirmed";
  return (
    <MotionConfig reducedMotion="user"><div className="grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16" data-status={done.status}>
      <div>
        <svg viewBox="0 0 64 64" className="size-20" fill="none" aria-hidden><motion.circle cx="32" cy="32" r="28" stroke="#b89a6a" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
          {ok ? <motion.path d="M20 33l8.500 8.500L45 24" stroke="#4a5f54" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.35 }} /> : <motion.path d="M32 18v15l10 6" stroke="#6b5238" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.35 }} />}</svg>
        <h2 ref={head} tabIndex={-1} className="mt-5 text-[clamp(2.2rem,4.500vw,3.400rem)] !outline-none">{ok ? b.confirmedTitle : b.pendingTitle}</h2>
        <p className="mt-3 text-xl text-ink-soft">{ok ? b.confirmedText : b.pendingText}</p>
        <p className="mt-8 text-ink-soft">{b.reference}</p><p className="font-display text-4xl tracking-wide" data-testid="reference">{done.reference}</p><p className="mt-1 max-w-md">{b.keepRef}</p>
        <dl className="mt-7 divide-y divide-rule border-y border-rule text-lg">{[[b.summary.treatment, t.name], [b.summary.doctor, d.name], [b.summary.when, `${fmtDateLong(date, locale)}, ${fmtTime(time, locale)}`], [b.summary.patient, name], [b.summary.where, address]].map(([k, v]) => <div key={k} className="grid gap-x-4 py-3 sm:grid-cols-[9rem_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        <div className="mt-8 flex flex-wrap gap-3"><a className="btn btn-metal" href={done.pdf}><Icon name="download" />{b.downloadPdf}</a><a className="btn btn-line" href={clinic.google.directionsUrl} target="_blank" rel="noopener"><Icon name="pin" />{m.common.directions}</a><Link className="btn btn-line" href={`/${locale}/appointment-status?ref=${done.reference}`}>{b.manage}</Link><button type="button" className="btn btn-quiet" onClick={reset}>{b.another}</button></div>
      </div>
      {done.message && <WhatsAppPreview text={done.message} note={b.simulated} />}
    </div></MotionConfig>
  );
}
export function WhatsAppPreview({ text, note }: { text: string; note: string }) {
  return <motion.figure className="self-start" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.4 }}>
    <div className="overflow-hidden rounded-[2rem] border-[6px] border-ink bg-[#e9e3d8]"><p className="bg-sage-ink px-5 py-3 font-semibold text-white">Smile Plus Dental Clinic</p><div className="min-h-64 p-4"><p className="w-[92%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 leading-relaxed shadow-sm">{text}</p></div></div>
    <figcaption className="mt-3 text-center font-semibold text-bronze-ink">{note}</figcaption></motion.figure>;
}
