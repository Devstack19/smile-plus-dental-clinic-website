import { redirect } from "next/navigation";
import { LoginForms } from "@/components/portal/forms";
import { PageHead } from "@/components/site/blocks";
import { currentUser } from "@/lib/auth";
import { isDemo } from "@/lib/env";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
export const generateMetadata = pageMeta("/portal/login", (m) => ({ title: m.portal.title, lead: m.portal.loginLead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params);
  if ((await currentUser())?.role === "patient") redirect(`/${l}/portal`);
  return <><PageHead title={m.portal.title} /><div className="wrap grid gap-12 py-14 lg:grid-cols-2"><LoginForms m={m} locale={l} />{isDemo() && <aside className="self-start rounded-3xl bg-marble p-8"><p className="text-lg">{m.demo.banner}</p><a href="/demo" className="btn btn-line mt-5">{m.demo.open}</a></aside>}</div></>;
}
