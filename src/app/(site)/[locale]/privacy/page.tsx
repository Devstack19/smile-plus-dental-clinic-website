import { LegalPage, legalMeta } from "@/components/site/legal-page";
import { ctx, type PageProps } from "@/lib/page";
export const generateMetadata = legalMeta("privacy", "/privacy");
export default async function Page({ params }: PageProps) { return <LegalPage slug="privacy" {...await ctx(params)} />; }
