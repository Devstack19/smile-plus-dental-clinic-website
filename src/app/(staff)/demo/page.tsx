import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { demoUnlocked } from "@/actions/auth";
import { EnterDemo, ResetDemo, UnlockDemo } from "@/components/admin/login";
import { isDemo } from "@/lib/env";
export const metadata = { title: "Presentation guide" };
const ROLES = [
  ["admin", "Enter as administrator", "Administrator", "Revenue and analytics, prices, dentists, website content, compliance documents, users and the audit log. Can read clinical records but not write them."],
  ["dentist", "Enter as dentist", "Dentist", "The patient record, tooth chart, visit notes, treatment plans and prescriptions. This is an invented associate, not Dr. Dewani."],
  ["receptionist", "Enter as reception", "Reception", "Calendar, bookings, registration, billing and stock. Clinical records stay closed to this role."],
  ["patient", "Enter as patient", "Patient", "Appointments, treatment plans, prescriptions, bills and privacy requests for one fictional patient."],
] as const;
export default async function Page() {
  if (!isDemo()) notFound();
  const open = await demoUnlocked();
  return <main><header className="marble border-b border-rule"><div className="wrap flex flex-wrap items-end justify-between gap-8 py-14"><div><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus Dental Clinic" width={960} height={324} sizes="200px" className="w-48" priority /><h1 className="mt-8 text-[clamp(2.4rem,5vw,3.8rem)]">Presentation guide</h1><p className="mt-3 max-w-xl text-xl text-ink-soft">Try every part of the platform with fictional records. Nothing here can reach a real patient, send a message or take money.</p></div></div></header>
    <div className="wrap py-14">{!open ? <UnlockDemo /> : <>
      <section className="grid gap-4 border-b border-rule pb-12 md:grid-cols-[1fr_1.7fr] md:gap-12"><h2 className="text-3xl">Start with a booking</h2><div><p className="text-lg">Book as a patient would, using any invented name and a number such as 90000 00077. The request appears at once in the reception calendar as “Waiting for confirmation”, with a simulated WhatsApp message beside it.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/en/book" className="btn btn-metal">Book appointment</Link><Link href="/gu" className="btn btn-line" lang="gu">ગુજરાતી વેબસાઇટ</Link><Link href="/hi" className="btn btn-line" lang="hi">हिन्दी वेबसाइट</Link></div></div></section>
      <ul>{ROLES.map(([r, b, t, d]) => <li key={r} className="grid items-start gap-4 border-b border-rule py-9 md:grid-cols-[1fr_1.7fr] md:gap-12"><h2 className="text-3xl">{t}</h2><div><p className="mb-5 text-lg">{d}</p><EnterDemo role={r} label={b} /></div></li>)}</ul>
      <section className="grid gap-4 pt-10 md:grid-cols-[1fr_1.7fr] md:gap-12"><h2 className="text-3xl">Start again</h2><div><p className="mb-5 text-lg">Puts the original fictional records back, dated from today. Roles you have open stay signed in.</p><ResetDemo /></div></section></>}</div>
    <footer className="wrap border-t border-rule py-8 text-ink-soft">Designed &amp; Developed by <strong className="text-ink">Webnora</strong></footer></main>;
}
