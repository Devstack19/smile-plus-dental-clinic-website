import { portalLogout } from "@/actions/portal";
import { PortalNav } from "@/components/portal/forms";
import { fill } from "@/i18n";
import { requirePatient } from "@/lib/auth";
import { ctx } from "@/lib/page";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { l, m } = await ctx(params), u = await requirePatient(l);
  return <div className="wrap py-10 md:py-14"><div className="mb-8 flex flex-wrap items-center justify-between gap-4"><p className="font-display text-3xl">{fill(m.portal.hello, { name: u.name })}</p><form action={portalLogout.bind(null, l)}><button className="btn btn-line btn-sm">{m.portal.logout}</button></form></div>
    <div className="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-14"><PortalNav m={m} locale={l} /><div className="min-w-0">{children}</div></div></div>;
}
