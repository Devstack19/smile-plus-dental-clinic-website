import { PrivacyForm } from "@/components/portal/forms";
import { requirePatient } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { fmtDate } from "@/lib/time";
export const generateMetadata = pageMeta("/portal/privacy", (m) => ({ title: m.portal.nav.privacy, lead: m.portal.privacy.lead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l), t = m.portal.privacy;
  const rows = await sql`select * from privacy_requests where patient_id = ${u.patient_id} order by created_at desc`;
  return <><h1 className="text-4xl">{m.portal.nav.privacy}</h1><p className="prose-w mb-8 mt-3 text-lg text-ink-soft">{t.lead}</p><PrivacyForm m={m} />{rows.length > 0 && <section className="mt-12"><h2 className="text-2xl">{t.earlier}</h2><ul className="divide-y divide-rule">{rows.map((r) => <li key={r.id} className="py-4"><p className="font-semibold">{t.kinds[r.kind as "access"]}, {t.states[r.status as "open"]}</p><p className="text-ink-soft">{fmtDate(r.created_at, l)}</p>{r.response && <p className="mt-2 border-l-2 border-gold pl-4">{r.response}</p>}</li>)}</ul></section>}</>;
}
