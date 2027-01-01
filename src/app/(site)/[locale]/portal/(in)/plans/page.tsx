import { PlanAnswer } from "@/components/portal/forms";
import { fill } from "@/i18n";
import { requirePatient } from "@/lib/auth";
import { sql } from "@/lib/db";
import { inr } from "@/lib/money";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
export const generateMetadata = pageMeta("/portal/plans", (m) => ({ title: m.portal.nav.plans, lead: m.portal.plans.lead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), t = m.portal.plans;
  const rows = await sql`select p.*, d.name as doctor from treatment_plans p join doctors d on d.id = p.doctor_id where p.patient_id = ${u.patient_id} and p.status <> 'draft' order by p.created_at desc`;
  return <><h1 className="text-4xl">{m.portal.nav.plans}</h1><p className="prose-w mt-3 text-lg text-ink-soft">{t.lead}</p>{rows.length ? rows.map((p) => { const items = p.items as { description: string; tooth?: string; cost: number }[]; return <article key={p.id} className="mt-8 rounded-3xl border border-rule bg-white p-7"><div className="flex flex-wrap items-start justify-between gap-3"><h2 className="text-2xl">{p.title}</h2><span className="rounded-full bg-[#f6efdf] px-4 py-1 font-semibold">{t.states[p.status as "approved"]}</span></div><p className="mt-1 text-ink-soft">{fill(t.approvedBy, { name: p.doctor })}</p>{p.details && <p className="mt-4 whitespace-pre-line">{p.details}</p>}<table className="mt-5 w-full text-left"><tbody>{items.map((i, n) => <tr key={n} className="border-t border-rule"><th scope="row" className="py-2.5 font-normal">{i.description}{i.tooth && `, ${i.tooth}`}</th><td className="text-right tabular-nums">{inr(i.cost)}</td></tr>)}<tr className="border-t-2 border-gold font-semibold"><th scope="row" className="py-2.5">{m.portal.bills.total}</th><td className="text-right tabular-nums">{inr(items.reduce((s, i) => s + i.cost, 0))}</td></tr></tbody></table>{p.status === "approved" && <PlanAnswer m={m} id={p.id} />}</article>; }) : <p className="mt-8 text-lg">{t.empty}</p>}</>;
}
