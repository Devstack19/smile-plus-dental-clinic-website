"use client";
import { useRouter } from "next/navigation";
import { createContext, startTransition as startRun, useActionState, useContext, useEffect, useRef, useState, useTransition } from "react";
import type { Out } from "@/actions/auth";
import { Icon } from "@/components/ui/icons";
import type { Field as F } from "@/lib/resources";

const Errors = createContext<Record<string, string>>({});
const Toast = createContext<(t: { ok: boolean; text: string }) => void>(() => {});
export const useToast = () => useContext(Toast);
export function ToastHost({ children }: { children: React.ReactNode }) {
  const [t, set] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (!t) return; const id = setTimeout(() => set(null), t.ok ? 4500 : 9000); return () => clearTimeout(id); }, [t]);
  return <Toast.Provider value={set}>{children}<div aria-live="polite" className="fixed inset-x-4 bottom-5 z-[90] mx-auto max-w-lg">{t && <div role={t.ok ? "status" : "alert"} className={`flex items-start gap-3 rounded-2xl px-5 py-3.5 text-white shadow-xl ${t.ok ? "bg-sage-ink" : "bg-danger"}`}><Icon name={t.ok ? "check" : "alert"} className="mt-0.5 shrink-0" /><span className="flex-1">{t.text}</span><button type="button" aria-label="Dismiss" onClick={() => set(null)}><Icon name="close" size={20} /></button></div>}</div></Toast.Provider>;
}
export function useRun() {
  const toast = useToast(), r = useRouter(), [busy, go] = useTransition();
  const run = (fn: () => Promise<Out>, done?: (o: Out) => void) => go(async () => { const o = await fn().catch((): Out => ({ ok: false, error: "The connection failed. Nothing was saved. Try again." })); if (o.error || o.message) toast({ ok: o.ok, text: o.error ?? o.message! }); if (o.ok) { done?.(o); if (o.to) r.push(o.to); } });
  return { run, busy };
}
/** A button that runs a server action, with a confirmation dialog when `confirm` is given. */
export function ActionButton({ action, children, confirm, className = "btn btn-line btn-sm", reason, disabled }: { action: (reason: string) => Promise<Out>; children: React.ReactNode; confirm?: { title: string; text: string; yes: string; danger?: boolean }; className?: string; reason?: string; disabled?: boolean }) {
  const { run, busy } = useRun(), d = useRef<HTMLDialogElement>(null), [why, setWhy] = useState("");
  return <><button type="button" disabled={busy || disabled} className={className} onClick={() => (confirm ? d.current?.showModal() : run(() => action("")))}>{children}</button>
    {confirm && <dialog ref={d} className="m-auto w-[min(92vw,30rem)] rounded-3xl bg-white-warm p-7 text-left text-ink backdrop:bg-ink/50"><h2 className="text-3xl">{confirm.title}</h2><p className="mt-2">{confirm.text}</p>{reason && <div className="field mt-5"><label>{reason}<input className="input mt-1 font-normal" value={why} maxLength={300} onChange={(e) => setWhy(e.target.value)} /></label></div>}<div className="mt-6 flex flex-wrap gap-3"><button type="button" className={`btn ${confirm.danger ? "btn-danger" : "btn-metal"}`} disabled={busy || (!!reason && !why.trim())} onClick={() => { d.current?.close(); run(() => action(why)); }}>{confirm.yes}</button><button type="button" className="btn btn-line" onClick={() => d.current?.close()}>Go back</button></div></dialog>}</>;
}
/** Form bound to a server action of shape (prev, FormData) => Out. Shows field errors inline and keeps what was typed. */
export function AForm({ action, children, submit = "Save changes", className = "grid gap-5 sm:grid-cols-2", reset, secondary }: { action: (p: Out | null, f: FormData) => Promise<Out>; children: React.ReactNode; submit?: string; className?: string; reset?: boolean; secondary?: React.ReactNode }) {
  const toast = useToast(), r = useRouter(), ref = useRef<HTMLFormElement>(null);
  const [st, run, busy] = useActionState(async (p: Out | null, f: FormData) => { const o = await action(p, f).catch((): Out => ({ ok: false, error: "The connection failed. Nothing was saved. Try again." })); if (o?.message || o?.error) toast({ ok: o.ok, text: o.error ?? o.message! }); if (o?.ok && reset) ref.current?.reset(); if (o?.ok && o.to) r.push(o.to); return o; }, null);
  useEffect(() => { if (st?.fields) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); }, [st]);
  return <Errors.Provider value={st?.fields ?? {}}><form ref={ref} noValidate onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startRun(() => run(f)); }} className={className}>{children}<div className="col-span-full flex flex-wrap items-center gap-3"><button className="btn btn-metal" disabled={busy}>{busy ? "Saving" : submit}</button>{secondary}{st?.fields && Object.keys(st.fields).length > 0 && <p role="alert" className="err">Check the marked fields.</p>}</div></form></Errors.Provider>;
}
export function AField({ f, value, options }: { f: F; value?: unknown; options?: { id: string; label: string }[] }) {
  const e = useContext(Errors)[f.key], id = `f-${f.key}`, by = [f.hint && `${id}-h`, e && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const v = value ?? f.initial, base = { id, name: f.key, "aria-invalid": e ? true : undefined, "aria-describedby": by, className: "input", lang: f.lang };
  const notes = <>{f.hint && <span id={`${id}-h`} className="hint block">{f.hint}</span>}{e && <span id={`${id}-e`} className="err block">{e}</span>}</>;
  if (f.type === "bool") return <div className={f.wide ? "col-span-full" : ""}><label className="check"><input type="checkbox" name={f.key} defaultChecked={!!v} aria-describedby={by} aria-invalid={e ? true : undefined} /><span>{f.label}{notes}</span></label></div>;
  const str = v == null ? "" : f.type === "money" ? String(Number(v) / 100) : f.type === "time" ? String(v).slice(0, 5) : String(v);
  return <div className={`field content-start ${f.wide ? "col-span-full" : ""}`}><label htmlFor={id}>{f.label}{f.required && <span className="text-danger" aria-hidden> *</span>}{f.required && <span className="sr-only"> (required)</span>}</label>
    {f.type === "textarea" ? <textarea {...base} rows={f.key.startsWith("body") ? 10 : 3} defaultValue={str} />
      : f.type === "select" || f.type === "ref" ? <select {...base} defaultValue={str}>{(!f.required || !str) && <option value="">{f.required ? "Choose" : "None"}</option>}{f.type === "ref" ? options?.map((o) => <option key={o.id} value={o.id}>{o.label}</option>) : Object.entries(f.options ?? {}).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      : f.type === "file" ? <input {...base} type="file" accept={f.category === "gallery" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"} className="input !py-2.5" />
      : <input {...base} defaultValue={str} type={{ text: "text", number: "number", money: "number", date: "date", time: "time", email: "email", phone: "tel" }[f.type]} step={f.type === "money" ? "0.01" : f.type === "time" ? 300 : f.key === "tax_percent" ? "0.01" : undefined} inputMode={f.type === "money" ? "decimal" : undefined} />}{notes}</div>;
}
