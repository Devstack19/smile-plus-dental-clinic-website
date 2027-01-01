import { LegalPage, legalMeta } from "@/components/site/legal-page";
import { ctx, type PageProps } from "@/lib/page";
export const generateMetadata = legalMeta("cancellation", "/cancellation-policy");
export default async function Page({ params }: PageProps) { return <LegalPage slug="cancellation" {...await ctx(params)} />; }
