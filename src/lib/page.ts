import { isLocale, messages, type Locale, type Messages } from "@/i18n";
import { meta } from "./seo";
export type PageProps = { params: Promise<{ locale: string }> };
export const ctx = async (p: Promise<{ locale: string }>): Promise<{ l: Locale; m: Messages }> => { const { locale } = await p; const l = isLocale(locale) ? locale : "en"; return { l, m: messages(l) }; };
/** Builds generateMetadata for a page whose title and description live in the message files. */
export const pageMeta = (path: string, get: (m: Messages) => { title: string; lead: string }, opts?: { index?: boolean }) =>
  async ({ params }: PageProps) => { const { l, m } = await ctx(params); const { title, lead } = get(m); return meta(l, path, title, lead, opts); };
