import { PageHead } from "@/components/site/blocks";
import { MessageForm } from "@/components/site/message-form";
import { clinic } from "@/config/clinic";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
export const generateMetadata = pageMeta("/feedback", (m) => m.feedback);
export default async function Page({ params }: PageProps) {
  const { m } = await ctx(params);
  return <><PageHead title={m.feedback.title} lead={m.feedback.lead} /><div className="wrap grid gap-12 py-14 lg:grid-cols-[1.4fr_1fr]"><div className="relative"><MessageForm m={m} fixed="feedback" /></div><aside className="self-start rounded-3xl bg-marble p-8"><p className="text-lg">{m.feedback.google}</p><a className="btn btn-line mt-5" href={clinic.google.reviewsUrl} target="_blank" rel="noopener">{m.home.reviewsLink}</a></aside></div></>;
}
