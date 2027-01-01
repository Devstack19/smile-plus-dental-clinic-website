import "server-only";
import { unstable_cache } from "next/cache";
import { sha256 } from "./crypto";
import { sql } from "./db";
import { getBookingSettings, getProfile } from "./settings";

/** Public, non-personal content. Cached for a minute and refreshed at once when staff publish a change.
 *  The key includes the database, so a demonstration and a live server can never share an entry. */
export const siteData = unstable_cache(async () => {
  const [hours, treatments, doctors, faqs, articles, gallery, docs, profile, booking] = await Promise.all([
    sql`select weekday, opens, closes from clinic_hours order by weekday, opens`,
    sql`select id, slug, name_en, name_gu, name_hi, duration_minutes, service_verified, published, bookable, price_from, price_to, price_note, price_published from treatments where published or bookable order by sort`,
    sql`select id, name, qualification, bio, accepts_online, case when registration_verified then registration_number end as registration_number, case when registration_verified then registration_council end as registration_council from doctors where active order by sort`,
    sql`select id, question_en, question_gu, question_hi, answer_en, answer_gu, answer_hi from faqs where published order by sort`,
    sql`select slug, title_en, title_gu, title_hi, excerpt_en, excerpt_gu, excerpt_hi, body_en, body_gu, body_hi, clinician_reviewed, published_on from articles where published order by published_on desc, title_en`,
    sql`select id, file_id, asset_path, caption_en, caption_gu, caption_hi, alt_text, kind from gallery_items where published order by sort`,
    sql`select id, title, number, issuer, expires_on, file_id from compliance_documents where public and verified order by title`,
    getProfile(), getBookingSettings(),
  ]);
  return JSON.parse(JSON.stringify({ hours, treatments, doctors, faqs, articles, gallery, docs, profile, booking })) as {
    hours: { weekday: number; opens: string; closes: string }[];
    treatments: ({ id: string; slug: string; duration_minutes: number; service_verified: boolean; published: boolean; bookable: boolean; price_from: number | null; price_to: number | null; price_note: string | null; price_published: boolean } & Record<string, unknown>)[];
    doctors: { id: string; name: string; qualification: string | null; bio: string | null; accepts_online: boolean; registration_number: string | null; registration_council: string | null }[];
    faqs: Record<string, string>[]; articles: (Record<string, string> & { clinician_reviewed: boolean })[];
    gallery: (Record<string, string> & { file_id: string | null; asset_path: string | null })[];
    docs: { id: string; title: string; number: string | null; issuer: string | null; expires_on: string | null; file_id: string | null }[];
    profile: Awaited<ReturnType<typeof getProfile>>; booking: Awaited<ReturnType<typeof getBookingSettings>>;
  };
}, ["site-data-v1", sha256(process.env.DATABASE_URL ?? "").slice(0, 16)], { tags: ["site"], revalidate: 60 });
