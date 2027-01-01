import { BookingWizard } from "@/components/site/booking-wizard";
import { MapCard, PageHead } from "@/components/site/blocks";
import { clinic } from "@/config/clinic";
import { pick } from "@/i18n";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { siteData } from "@/lib/site-data";
import { addDays, istDate } from "@/lib/time";
export const generateMetadata = pageMeta("/book", (m) => ({ title: m.booking.title, lead: m.booking.pendingText }));
export default async function Page({ params, searchParams }: PageProps & { searchParams: Promise<{ treatment?: string }> }) {
  const { l, m } = await ctx(params), d = await siteData(), { treatment } = await searchParams;
  return <><PageHead title={m.booking.title} /><div className="wrap py-12 md:py-16"><BookingWizard m={m} locale={l} initial={typeof treatment === "string" ? treatment : undefined} autoConfirm={d.booking.autoConfirm} maxDate={addDays(istDate(), d.booking.maxAdvanceDays)} map={<MapCard m={m} locale={l} />} address={`${clinic.address.line1}, ${clinic.address.city}`}
    treatments={d.treatments.filter((t) => t.bookable).map((t) => ({ id: t.id, slug: t.slug, name: pick(t, "name", l), duration: t.duration_minutes }))} doctors={d.doctors.filter((x) => x.accepts_online).map((x) => ({ id: x.id, name: x.name, qualification: x.qualification }))} /></div></>;
}
