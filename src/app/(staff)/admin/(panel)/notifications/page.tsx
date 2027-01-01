import Link from "next/link";
import { Head, More, Panel, Pill } from "@/components/admin/bits";
import { Reminders, Retry } from "@/components/admin/system-forms";
import en from "@/i18n/en";
import gu from "@/i18n/gu";
import hi from "@/i18n/hi";
import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { fmtDateTime } from "@/lib/time";
export const metadata = { title: "Notifications" };
const NAMES: Record<keyof typeof en.notify, string> = { booking_received: "Request received", booking_confirmed: "Appointment confirmed", booking_rescheduled: "Appointment moved", booking_cancelled: "Appointment cancelled", reminder: "Reminder, the day before", follow_up: "Follow-up due", payment_receipt: "Payment receipt" };
export default async function Page() {
  await requireStaff("notifications"); const counts = await sql`select status, count(*)::int as n from notifications where created_at > now() - interval '30 days' group by 1 order by 2 desc`, failed = await sql`select n.id, n.channel, n.error, n.created_at, p.name as patient from notifications n left join patients p on p.id = n.patient_id where n.status = 'failed' order by n.created_at desc limit 20`;
  return <><Head title="Notifications" lead={isDemo() ? "In presentation mode every message is simulated. Nothing leaves this system." : "Messages go only to patients who agreed, and never contain clinical details."}><Reminders /><Link className="btn btn-line btn-sm" href="/admin/r/notifications">Open message log</Link></Head>
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.7fr]"><div className="grid content-start gap-6"><Panel title="Last 30 days">{counts.length ? <ul className="space-y-2">{counts.map((c) => <li key={c.status} className="flex justify-between"><Pill s={c.status} label={c.status[0].toUpperCase() + c.status.slice(1)} /><span className="font-semibold tabular-nums">{c.n}</span></li>)}</ul> : <p className="text-ink-soft">No messages.</p>}</Panel><Panel title="Failed messages">{failed.length ? <ul className="divide-y divide-rule">{failed.map((f) => <li key={f.id} className="py-2.5"><p className="font-semibold">{f.patient}, {f.channel}</p><p className="text-ink-soft">{f.error}, {fmtDateTime(f.created_at)}</p><Retry id={f.id} /></li>)}</ul> : <p className="text-ink-soft">None.</p>}</Panel></div>
      <Panel title="Message texts"><p className="mb-4 text-ink-soft">WhatsApp and SMS texts must be registered with the provider before use, so they are changed in code together with the approved template. Gujarati and Hindi texts need a review by the clinic.</p><div className="divide-y divide-rule">{(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((k) => <details key={k} className="py-3"><summary className="text-lg font-semibold">{NAMES[k]}</summary>{([["en", en], ["gu", gu], ["hi", hi]] as const).map(([l, m]) => <p key={l} lang={l} className="mt-3 rounded-2xl rounded-tl-sm bg-[#e9efea] px-4 py-3">{m.notify[k]}</p>)}</details>)}</div><p className="mt-4"><More href="/admin/r/notifications?status=skipped">See who was not messaged and why</More></p></Panel></div></>;
}
