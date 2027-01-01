import en, { type Messages as Core } from "./en";
import { extraByLocale as extra, type Extra } from "./extra";
import gu from "./gu";
import hi from "./hi";
export type Messages = Core & { x: Extra };
export const locales = ["en", "gu", "hi"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: unknown): v is Locale => locales.includes(v as Locale);
const all: Record<Locale, Messages> = { en: { ...en, x: extra.en }, gu: { ...gu, x: extra.gu }, hi: { ...hi, x: extra.hi } };
export const messages = (l: Locale) => all[l];
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
/** Reads a per-language database column, falling back to English. */
export const pick = (row: Record<string, unknown>, field: string, l: Locale) => String(row[`${field}_${l}`] || row[`${field}_en`] || "");
