import { PageHead } from "@/components/site/blocks";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/qualifications", (m) => m.training);
export default async function Page({ params }: PageProps) {
  const { m } = await ctx(params), d = await siteData();
  const rows = [{ k: m.training.type.degree, t: m.training.degree, x: m.training.degreeText }, ...(d.profile.showTraining ? [{ k: m.training.type.course, t: m.training.course, x: m.training.courseText }] : [])];
  return <><PageHead title={m.training.title} lead={m.training.lead} />
    <dl className="wrap divide-y divide-rule py-10">{rows.map((r) => <div key={r.t} className="grid gap-3 py-9 md:grid-cols-[14rem_1fr]"><dt className="text-lg font-semibold text-bronze-ink">{r.k}</dt><dd><h2 className="text-3xl">{r.t}</h2><p className="prose-w mt-3 text-lg text-ink-soft">{r.x}</p><p className="mt-4 inline-block rounded-full bg-[#f6efdf] px-4 py-1 text-[1rem]">{m.training.pending}</p></dd></div>)}</dl></>;
}
