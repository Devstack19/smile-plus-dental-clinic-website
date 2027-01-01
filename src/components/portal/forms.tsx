"use client";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState, useTransition } from "react";
import * as act from "@/actions/portal";
import { errText, Field } from "@/components/site/form-bits";
import { CancelDialog, MovePicker } from "@/components/site/status-manager";
import { Icon } from "@/components/ui/icons";
import type { Locale, Messages } from "@/i18n";

type L = { m: Messages; locale: Locale };
function useAct() {
  const [res, set] = useState<act.Res | null>(null), [busy, go] = useTransition(), [n, tick] = useState(0);
  const run = (fn: () => Promise<act.Res>, done?: () => void) => go(async () => { const r = await fn().catch(() => ({ ok: false as const, error: "generic" as const })); set(r); tick((x) => x + 1); if (r.ok) done?.(); });
  return { res, busy, run, n, error: res && !res.ok ? res : null };
}
const Ok = ({ text }: { text: string }) => <p role="status" className="flex gap-3 rounded-2xl bg-[#e3ebe5] px-5 py-3.5 font-semibold"><Icon name="check" />{text}</p>;

export function PortalNav({ m, locale }: L) {
  const p = usePathname(), n = m.portal.nav, ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.querySelector("[aria-current]")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [p]);
  return <nav ref={ref} aria-label={m.portal.title} className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0"><ul className="flex gap-1 lg:grid">{([["", n.home], ["/appointments", n.appointments], ["/history", n.history], ["/plans", n.plans], ["/records", n.records], ["/bills", n.bills], ["/profile", n.profile], ["/privacy", n.privacy]] as const).map(([h, t]) => { const href = `/${locale}/portal${h}`, on = p === href; return <li key={h}><Link href={href} aria-current={on ? "page" : undefined} className={`block whitespace-nowrap rounded-xl px-4 py-2.5 ${on ? "bg-marble font-semibold" : "hover:bg-marble/60"}`}>{t}</Link></li>; })}</ul></nav>;
}

export function LoginForms({ m, locale }: L) {
  const [mode, setMode] = useState<"login" | "activate">("login"), a = useAct(), r = useRouter(), p = m.portal;
  const act2 = mode === "activate";
  return <div className="max-w-md"><h2 className="text-3xl">{act2 ? p.activateTitle : p.loginTitle}</h2><p className="mt-2 text-ink-soft">{act2 ? p.activateLead : p.loginLead}</p>
    <form className="mt-7 grid gap-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? ""); a.run(() => (act2 ? act.portalActivate(s("phone"), s("code"), s("password")) : act.portalLogin(s("phone"), s("password"))), () => r.push(`/${locale}/portal`)); }}>
      <Field id="lg-phone" label={m.fields.phone}>{(x) => <input {...x} name="phone" type="tel" required autoComplete="username" />}</Field>
      {act2 && <Field id="lg-code" label={p.code} error={a.error?.field === "code" ? errText(m, a.error.error) : undefined}>{(x) => <input {...x} name="code" required autoComplete="one-time-code" autoCapitalize="characters" />}</Field>}
      <Field key={mode} id="lg-pw" label={act2 ? m.fields.newPassword : m.fields.password} hint={act2 ? p.passwordHint : undefined} error={a.error?.field === "password" ? errText(m, a.error.error) : undefined}>{(x) => <input {...x} name="password" type="password" required autoComplete={act2 ? "new-password" : "current-password"} />}</Field>
      {a.error && !a.error.field && <p role="alert" className="err">{errText(m, a.error.error)}</p>}
      <button className="btn btn-metal justify-self-start" disabled={a.busy}>{act2 ? p.activate : p.login}</button></form>
    <p className="mt-6"><button type="button" className="link" onClick={() => setMode(act2 ? "login" : "activate")}>{act2 ? p.haveAccount : p.haveCode}</button></p>{!act2 && <p className="hint mt-3">{p.forgot}</p>}</div>;
}

export function OwnAppointment({ m, locale, a, maxDate }: L & { a: { id: string; doctor_id: string; treatment_id: string }; maxDate: string }) {
  const [move, setMove] = useState(false), x = useAct();
  return <div className="mt-4"><div className="flex flex-wrap gap-3"><button type="button" className="btn btn-line btn-sm" aria-expanded={move} onClick={() => setMove(!move)}>{m.status.reschedule}</button><CancelDialog m={m} busy={x.busy} triggerClass="btn btn-line btn-sm" onCancel={(reason) => x.run(() => act.changeOwn(a.id, { cancel: true, reason }))} /></div>
    {x.error && <p role="alert" className="err mt-4">{errText(m, x.error.error)}</p>}{x.res?.ok && <div className="mt-4"><Ok text={m.status.rescheduled} /></div>}
    {move && <div className="mt-6"><MovePicker m={m} locale={locale} doctorId={a.doctor_id} treatmentId={a.treatment_id} maxDate={maxDate} busy={x.busy} version={x.n} onMove={(date, time) => x.run(() => act.changeOwn(a.id, { date, time }), () => setMove(false))} /></div>}</div>;
}

export function HistoryForm({ m }: { m: Messages }) {
  const h = m.portal.history, x = useAct(), f = useRef<HTMLFormElement>(null);
  return <form ref={f} className="grid gap-5" onSubmit={(e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget)) as never; x.run(() => act.sendHistory(d), () => f.current?.reset()); }}>
    {(["conditions", "allergies", "medications", "previous_procedures", "dental_history"] as const).map((k) => <Field key={k} id={`h-${k}`} label={h[k]} hint={k === "conditions" ? h.conditionsHint : undefined} error={x.error?.field === k ? errText(m, x.error.error) : undefined}>{(a) => <textarea {...a} name={k} rows={2} maxLength={2000} />}</Field>)}
    <div className="grid gap-5 sm:grid-cols-2">{(["tobacco", "pregnancy"] as const).map((k) => <Field key={k} id={`h-${k}`} label={h[k]} optional={m.common.optional}>{(a) => <input {...a} name={k} maxLength={200} />}</Field>)}</div>
    {x.error && !x.error.field && <p role="alert" className="err">{errText(m, x.error.error)}</p>}{x.res?.ok && <Ok text={h.sent} />}
    <button className="btn btn-metal justify-self-start" disabled={x.busy}>{h.send}</button></form>;
}
export function PlanAnswer({ m, id }: { m: Messages; id: string }) {
  const x = useAct();
  return <div className="mt-5"><div className="flex gap-3"><button className="btn btn-metal btn-sm" disabled={x.busy} onClick={() => x.run(() => act.answerPlan(id, "accepted"))}>{m.portal.plans.accept}</button><button className="btn btn-line btn-sm" disabled={x.busy} onClick={() => x.run(() => act.answerPlan(id, "declined"))}>{m.portal.plans.decline}</button></div>{x.error && <p role="alert" className="err mt-3">{errText(m, x.error.error)}</p>}</div>;
}
type P = { name: string; phone: string; email: string | null; address: string | null; emergency_contact: string | null; preferred_locale: Locale; consent_whatsapp: boolean; consent_sms: boolean; consent_email: boolean };
export function ProfileForm({ m, p }: { m: Messages; p: P }) {
  const x = useAct(), t = m.portal.profile;
  return <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? ""); x.run(() => act.saveProfile({ email: s("email"), address: s("address"), emergency: s("emergency"), locale: s("locale") as Locale, whatsapp: f.has("whatsapp"), sms: f.has("sms"), emailOk: f.has("emailOk") })); }}>
    <p className="text-lg"><strong>{p.name}</strong><br />{p.phone}</p><p className="hint">{t.contactOnly}</p>
    <Field id="pf-email" label={m.fields.email} optional={m.common.optional} error={x.error?.field === "email" ? errText(m, "email") : undefined}>{(a) => <input {...a} name="email" type="email" defaultValue={p.email ?? ""} autoComplete="email" />}</Field>
    <Field id="pf-address" label={m.fields.address} optional={m.common.optional}>{(a) => <input {...a} name="address" defaultValue={p.address ?? ""} maxLength={300} autoComplete="street-address" />}</Field>
    <Field id="pf-em" label={m.fields.emergency} optional={m.common.optional}>{(a) => <input {...a} name="emergency" defaultValue={p.emergency_contact ?? ""} maxLength={120} />}</Field>
    <Field id="pf-l" label={t.language}>{(a) => <select {...a} name="locale" defaultValue={p.preferred_locale}><option value="gu" lang="gu">ગુજરાતી</option><option value="hi" lang="hi">हिन्दी</option><option value="en" lang="en">English</option></select>}</Field>
    <fieldset className="grid gap-3"><legend className="font-display text-2xl">{t.prefs}</legend><p className="text-ink-soft">{t.prefsLead}</p>{([["whatsapp", "WhatsApp", p.consent_whatsapp], ["sms", "SMS", p.consent_sms], ["emailOk", m.fields.email, p.consent_email]] as const).map(([k, l, v]) => <label key={k} className="check"><input type="checkbox" name={k} defaultChecked={v} />{l}</label>)}</fieldset>
    {x.error && !x.error.field && <p role="alert" className="err">{errText(m, x.error.error)}</p>}{x.res?.ok && <Ok text={m.common.saved} />}<button className="btn btn-metal justify-self-start" disabled={x.busy}>{m.common.save}</button></form>;
}
export function PasswordForm({ m }: { m: Messages }) {
  const x = useAct(), f = useRef<HTMLFormElement>(null);
  return <form ref={f} className="grid max-w-md gap-5" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); x.run(() => act.changePassword(String(d.get("current")), String(d.get("next"))), () => f.current?.reset()); }}>
    {(["current", "next"] as const).map((k) => <Field key={k} id={`pw-${k}`} label={k === "current" ? m.fields.currentPassword : m.fields.newPassword} hint={k === "next" ? m.portal.passwordHint : undefined} error={x.error?.field === k ? errText(m, x.error.error) : undefined}>{(a) => <input {...a} name={k} type="password" required autoComplete={k === "current" ? "current-password" : "new-password"} />}</Field>)}
    {x.error && !x.error.field && <p role="alert" className="err">{errText(m, x.error.error)}</p>}{x.res?.ok && <Ok text={m.portal.profile.passwordChanged} />}<button className="btn btn-line justify-self-start" disabled={x.busy}>{m.portal.profile.password}</button></form>;
}
export function PrivacyForm({ m }: { m: Messages }) {
  const x = useAct(), f = useRef<HTMLFormElement>(null), t = m.portal.privacy;
  return <form ref={f} className="grid gap-5" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); x.run(() => act.sendPrivacyRequest(String(d.get("kind")), String(d.get("details"))), () => f.current?.reset()); }}>
    <Field id="pr-k" label={t.kind}>{(a) => <select {...a} name="kind">{Object.entries(t.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
    <Field id="pr-d" label={t.details} optional={m.common.optional}>{(a) => <textarea {...a} name="details" rows={4} maxLength={1000} />}</Field>
    {x.error && <p role="alert" className="err">{errText(m, x.error.error)}</p>}{x.res?.ok && <Ok text={t.sent} />}<button className="btn btn-metal justify-self-start" disabled={x.busy}>{t.send}</button></form>;
}
type Rzp = new (o: object) => { open: () => void };
export function PayButton({ m, id, mode, amount, nonce }: { m: Messages; id: string; mode: "demo" | "razorpay"; amount: string; nonce?: string }) {
  const x = useAct(), b = m.portal.bills, [failed, setFailed] = useState(false);
  const pay = async () => { setFailed(false); const o = await act.startPayment(id).catch(() => null), R = (window as unknown as { Razorpay?: Rzp }).Razorpay; if (!o?.ok || !R) return setFailed(true);
    new R({ key: o.key, order_id: o.order, amount: o.amount, currency: "INR", name: "Smile Plus Dental Clinic", description: o.number, handler: (r: never) => x.run(() => act.finishPayment(r)) }).open(); };
  return <div>{mode === "razorpay" && <Script src="https://checkout.razorpay.com/v1/checkout.js" nonce={nonce} strategy="afterInteractive" />}<button className="btn btn-metal btn-sm" disabled={x.busy} onClick={() => (mode === "demo" ? x.run(() => act.simulatePayment(id)) : pay())}>{mode === "demo" ? b.payDemo : b.payOnline} ({amount})</button>{(failed || x.error) && <p role="alert" className="err mt-2">{b.payFailed}</p>}</div>;
}
