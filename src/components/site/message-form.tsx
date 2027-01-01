"use client";
import { useRef, useState, useTransition } from "react";
import { sendMessage } from "@/actions/public";
import { fill, type Messages } from "@/i18n";
import { errText, Field } from "./form-bits";
import { Icon } from "@/components/ui/icons";

export function MessageForm({ m, fixed }: { m: Messages; fixed?: "feedback" }) {
  const [kind, setKind] = useState<"enquiry" | "feedback" | "grievance">(fixed ?? "enquiry");
  const [res, setRes] = useState<Awaited<ReturnType<typeof sendMessage>> | null>(null);
  const [busy, go] = useTransition(); const form = useRef<HTMLFormElement>(null);
  const e = res && !res.ok ? res.fields ?? {} : {};
  if (res?.ok) return <div role="status" className="flex gap-4 rounded-2xl bg-[#e9efea] p-6 text-lg"><Icon name="check" className="mt-1 shrink-0 text-sage-ink" />{fill(m.contact.sent, { ref: res.reference })}</div>;
  return (
    <form ref={form} noValidate className="grid gap-5" onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget), s = (k: string) => String(f.get(k) ?? "");
      go(async () => { const r = await sendMessage({ kind, name: s("name"), phone: s("phone"), email: s("email"), body: s("body"), rating: f.get("rating") ? Number(f.get("rating")) : null, website: s("website") }); setRes(r); if (!r.ok) setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()); }); }}>
      {!fixed && <fieldset><legend className="label mb-2">{m.message.kind}</legend><div className="flex flex-wrap gap-2">{(["enquiry", "feedback", "grievance"] as const).map((k) => <label key={k} className="cursor-pointer rounded-full border border-[#a39d8f] bg-white px-4 py-2 has-checked:border-bronze-ink has-checked:bg-[#f6efdf] has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-sage-ink"><input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />{m.message[k]}</label>)}</div></fieldset>}
      {kind === "feedback" && <fieldset aria-describedby={e.rating ? "rate-e" : undefined}><legend className="label mb-2">{m.message.rating}</legend><div className="flex flex-wrap gap-2">{m.message.ratingLabels.map((t, i) => <label key={t} className="cursor-pointer rounded-full border border-[#a39d8f] bg-white px-4 py-2 has-checked:border-bronze-ink has-checked:bg-[#f6efdf] has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-sage-ink"><input type="radio" name="rating" value={i + 1} className="sr-only" />{t}</label>)}</div>{e.rating && <p id="rate-e" className="err mt-2">{errText(m, e.rating)}</p>}</fieldset>}
      <Field id="msg-name" label={m.fields.name} error={errText(m, e.name)}>{(a) => <input {...a} name="name" autoComplete="name" />}</Field>
      <div className="grid gap-5 sm:grid-cols-2"><Field id="msg-phone" label={m.fields.phone} optional={m.common.optional} error={errText(m, e.phone)}>{(a) => <input {...a} name="phone" type="tel" autoComplete="tel" />}</Field><Field id="msg-email" label={m.fields.email} optional={m.common.optional} error={errText(m, e.email)}>{(a) => <input {...a} name="email" type="email" autoComplete="email" />}</Field></div>
      <Field id="msg-body" label={m.message.body} error={errText(m, e.body)}>{(a) => <textarea {...a} name="body" rows={5} maxLength={2000} />}</Field>
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {res && !res.ok && res.error && <p role="alert" className="err">{errText(m, res.error)}</p>}
      <button className="btn btn-metal justify-self-start" disabled={busy}>{m.common.submit}</button>
    </form>
  );
}
