import { LegalPage, legalMeta } from "@/components/site/legal-page";
import { ctx, type PageProps } from "@/lib/page";
export const generateMetadata = legalMeta("rights", "/patient-rights");
export default async function Page({ params }: PageProps) { return <LegalPage slug="rights" {...await ctx(params)} />; }
