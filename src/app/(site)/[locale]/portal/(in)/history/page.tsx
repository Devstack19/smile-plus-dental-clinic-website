import { HistoryForm } from "@/components/portal/forms";
import { requirePatient } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { fmtDate } from "@/lib/time";
export const generateMetadata = pageMeta("/portal/history", (m) => ({ title: m.portal.nav.history, lead: m.portal.history.lead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), h = m.portal.history;
  const rows = await sql`select * from medical_histories where patient_id = ${u.patient_id} and source = 'patient' order by created_at desc limit 20`;
  return <><h1 className="text-4xl">{m.portal.nav.history}</h1><p className="prose-w mb-8 mt-3 text-lg text-ink-soft">{h.lead}</p><HistoryForm m={m} />
    {rows.length > 0 && <section className="mt-14"><h2 className="text-2xl">{h.last}</h2>{rows.map((r) => <details key={r.id} className="border-b border-rule py-4"><summary className="text-lg font-semibold">{fmtDate(r.created_at, l)}, {r.reviewed_at ? h.reviewed : h.waiting}</summary><dl className="mt-3 space-y-2">{(["conditions", "allergies", "medications", "previous_procedures", "dental_history", "tobacco", "pregnancy"] as const).filter((k) => r[k]).map((k) => <div key={k}><dt className="text-ink-soft">{h[k]}</dt><dd className="whitespace-pre-line">{r[k]}</dd></div>)}</dl></details>)}</section>}</>;
}
