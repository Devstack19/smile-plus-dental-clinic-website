"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { isLocale, messages } from "@/i18n";
export default function NotFound() {
  const { locale } = useParams(); const l = isLocale(locale) ? locale : "en"; const m = messages(l).notFound;
  return <div className="wrap py-28"><h1 className="text-5xl">{m.title}</h1><p className="mt-4 text-xl text-ink-soft">{m.text}</p><Link href={`/${l}`} className="btn btn-metal mt-8">{m.home}</Link></div>;
}
