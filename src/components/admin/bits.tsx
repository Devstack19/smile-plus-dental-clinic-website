import Link from "next/link";
import { inr } from "@/lib/money";
import { showPhone } from "@/lib/phone";
import type { Col } from "@/lib/resources";
import { fmtDate, fmtDateTime, fmtTime, weekdayName } from "@/lib/time";

const TONE: Record<string, string> = {};
for (const k of ["confirmed", "checked_in", "approved", "accepted", "captured", "issued", "ok", "delivered", "read", "sent", "resolved", "completed", "paid"]) TONE[k] = "bg-[#dfe9e2] text-[#2f4a3c]";
for (const k of ["pending", "draft", "soon", "due", "part", "open", "in_progress", "simulated", "queued", "sending", "created", "planned"]) TONE[k] = "bg-[#f3e6c8] text-[#5d4312]";
for (const k of ["cancelled", "no_show", "expired", "overdue", "low", "failed", "void", "reversed", "declined", "unpaid"]) TONE[k] = "bg-[#f3dfda] text-[#7c2b1d]";
export const Pill = ({ s, label }: { s: string; label?: string }) => <span data-status={s} className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[.95rem] font-semibold ${TONE[s] ?? "bg-marble text-ink"}`}>{label ?? s}</span>;

export function cell(c: Col, v: unknown): React.ReactNode {
  if (v === null || v === undefined || v === "") return <span className="text-ink-soft" aria-label="empty">–</span>;
  switch (c.type) {
    case "money": return inr(Number(v));
    case "date": return fmtDate(String(v));
    case "datetime": return fmtDateTime(v as Date);
    case "time": return fmtTime(String(v).slice(0, 5));
    case "weekday": return weekdayName(Number(v));
    case "phone": return showPhone(String(v));
    case "bool": return v ? "Yes" : "No";
    case "status": return <Pill s={String(v)} label={c.labels?.[String(v)]} />;
    case "number": return new Intl.NumberFormat("en-IN").format(Number(v));
    default: { const t = c.labels?.[String(v)] ?? String(v); return t.length > 90 ? <span title={t}>{t.slice(0, 88)}…</span> : t; }
  }
}
export function Head({ title, lead, children }: { title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return <header className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[2.2rem]">{title}</h1>{lead && <p className="mt-1.5 max-w-2xl text-ink-soft">{lead}</p>}</div>{children && <div className="flex flex-wrap gap-2.5">{children}</div>}</header>;
}
export const Panel = ({ title, children, action, className = "" }: { title?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) => <section className={`min-w-0 rounded-2xl border border-rule bg-white p-5 md:p-6 ${className}`}>{title && <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[1.45rem]">{title}</h2>{action}</div>}{children}</section>;
export const More = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="link text-[1rem]">{children}</Link>;
export const KV = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="divide-y divide-rule">{rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => <div key={k} className="grid gap-x-4 py-2 sm:grid-cols-[11rem_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="min-w-0 whitespace-pre-line break-words">{v}</dd></div>)}</dl>;
