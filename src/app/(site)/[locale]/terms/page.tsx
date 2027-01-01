import { LegalPage, legalMeta } from "@/components/site/legal-page";
import { ctx, type PageProps } from "@/lib/page";
export const generateMetadata = legalMeta("terms", "/terms");
export default async function Page({ params }: PageProps) { return <LegalPage slug="terms" {...await ctx(params)} />; }
