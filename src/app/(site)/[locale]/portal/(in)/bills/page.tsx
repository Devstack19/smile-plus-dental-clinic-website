import { headers } from "next/headers";
import { PayButton } from "@/components/portal/forms";
import { requirePatient } from "@/lib/auth";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { inr } from "@/lib/money";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { razorpay } from "@/lib/payments";
import { fmtDate } from "@/lib/time";
export const generateMetadata = pageMeta("/portal/bills", (m) => ({ title: m.portal.nav.bills, lead: m.portal.bills.lead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), t = m.portal.bills;
  const rows = await sql`select i.id, i.number, i.issue_date, i.total, coalesce((select sum(amount) from payments where invoice_id = i.id and status = 'captured'), 0)::int as paid from invoices i where i.patient_id = ${u.patient_id} and i.kind = 'invoice' and i.status = 'issued' order by i.issue_date desc, i.number desc`;
  const pays = await sql`select y.id, y.receipt_no, y.amount, y.paid_at, y.invoice_id from payments y join invoices i on i.id = y.invoice_id where i.patient_id = ${u.patient_id} and y.status = 'captured' order by y.paid_at desc`;
  const mode = isDemo() ? "demo" as const : razorpay() ? "razorpay" as const : null, nonce = (await headers()).get("x-nonce") ?? undefined;
  return <><h1 className="text-4xl">{m.portal.nav.bills}</h1><p className="mt-3 text-lg text-ink-soft">{t.payClinic}</p>{rows.length ? <ul className="mt-6 divide-y divide-rule border-y border-rule">{rows.map((i) => <li key={i.id} className="grid gap-4 py-6 md:grid-cols-[1fr_auto]"><div><p className="text-lg font-semibold"><a className="link" href={signedDocUrl("invoice", i.id)} target="_blank" rel="noopener">{i.number}</a></p><p className="text-ink-soft">{fmtDate(i.issue_date, l)}</p>{pays.some((p) => p.invoice_id === i.id) && <p className="mt-2">{t.receipts}: {pays.filter((p) => p.invoice_id === i.id).map((p) => <a key={p.id} className="link mr-4" href={signedDocUrl("receipt", p.id)} target="_blank" rel="noopener">{p.receipt_no} ({inr(p.amount)})</a>)}</p>}</div><div className="md:text-right"><dl className="grid grid-cols-[auto_auto] justify-start gap-x-6 tabular-nums md:justify-end"><dt>{t.total}</dt><dd>{inr(i.total)}</dd><dt>{t.paid}</dt><dd>{inr(i.paid)}</dd><dt className="font-semibold">{t.balance}</dt><dd className="font-semibold">{inr(i.total - i.paid)}</dd></dl>{i.total > i.paid && mode && <div className="mt-4"><PayButton m={m} id={i.id} mode={mode} amount={inr(i.total - i.paid)} nonce={nonce} /></div>}</div></li>)}</ul> : <p className="mt-8 text-lg">{t.empty}</p>}</>;
}
