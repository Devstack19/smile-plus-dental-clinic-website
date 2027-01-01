import type { Shot } from "@/components/site/lightbox";
import { pick, type Locale } from "@/i18n";
import type { siteData } from "./site-data";
type Item = Awaited<ReturnType<typeof siteData>>["gallery"][number];
export const toShots = (items: Item[], l: Locale, note: string | ((g: { kind?: string }) => string)): Shot[] => items.map((g) => ({ id: g.id, src: g.file_id ? `/api/public-image/${g.file_id}` : g.asset_path!, alt: g.alt_text, caption: pick(g, "caption", l), note: typeof note === "string" ? note : note({ kind: g.kind }), marble: !g.file_id }));
