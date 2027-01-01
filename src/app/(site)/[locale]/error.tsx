"use client";
import { useParams } from "next/navigation";
import { isLocale, messages } from "@/i18n";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { locale } = useParams(); const m = messages(isLocale(locale) ? locale : "en").error;
  return <div className="wrap py-28" role="alert"><h1 className="text-5xl">{m.title}</h1><p className="mt-4 text-xl text-ink-soft">{m.text}</p><button onClick={reset} className="btn btn-metal mt-8">{m.retry}</button></div>;
}
