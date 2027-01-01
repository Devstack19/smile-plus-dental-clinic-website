import Link from "next/link";
import { BookBand, PageHead } from "@/components/site/blocks";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
export const generateMetadata = pageMeta("/doctor", (m) => m.doctor);
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), d = await siteData(), doc = d.doctors[0];
  return <><PageHead title={m.doctor.title} lead={m.doctor.lead}><p className="font-display text-2xl text-bronze-ink">{m.doctor.role}</p></PageHead>
    <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
      <section><h2 className="text-3xl">{m.doctor.focus}</h2><p className="prose-w mt-4 text-lg text-ink-soft">{m.doctor.focusText}</p>
        {doc?.bio && <p className="prose-w mt-4 whitespace-pre-line text-lg text-ink-soft">{doc.bio}</p>}
        <ul className="mt-6 flex flex-wrap gap-3">{d.treatments.filter((t) => t.published).map((t) => <li key={t.id}><Link className="btn btn-line btn-sm" href={`/${l}/treatments/${t.slug}`}>{pick(t, "name", l)}</Link></li>)}</ul>
        <p className="mt-8"><Link className="link" href={`/${l}/qualifications`}>{m.home.trainingLink}</Link></p></section>
      <section className="self-start rounded-3xl bg-marble p-8"><h2 className="text-2xl">{m.doctor.reg}</h2>
        {doc?.registration_number ? <dl className="mt-3"><dt className="text-ink-soft">{m.registrations.number}</dt><dd className="text-xl font-semibold">{doc.registration_number}</dd><dt className="mt-3 text-ink-soft">{m.doctor.regCouncil}</dt><dd>{doc.registration_council}</dd></dl> : <p className="mt-3">{m.doctor.regPending}</p>}</section>
    </div><BookBand m={m} locale={l} phone={d.profile.phone} /></>;
}
