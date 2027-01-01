import { PageHead } from "@/components/site/blocks";
import { StatusManager } from "@/components/site/status-manager";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
import { addDays, istDate } from "@/lib/time";
export const generateMetadata = pageMeta("/appointment-status", (m) => m.status, { index: false });
export default async function Page({ params, searchParams }: PageProps & { searchParams: Promise<{ ref?: string }> }) {
  const { l, m } = await ctx(params), { booking } = await siteData(), { ref } = await searchParams;
  return <><PageHead title={m.status.title} lead={m.status.lead} /><div className="wrap py-14"><StatusManager m={m} locale={l} initialRef={typeof ref === "string" ? ref.slice(0, 12) : ""} maxDate={addDays(istDate(), booking.maxAdvanceDays)} noticeHours={booking.changeNoticeHours} /></div></>;
}
