import { sql, type Tx } from "./db";
import { isDemo } from "./env";
import { fill, isLocale, messages, type Locale, type Messages } from "@/i18n";
import { sendEmail, sendSms, sendWhatsApp } from "./providers";

export type Template = keyof Messages["notify"];
type Patient = { id: string; phone: string; email: string | null; preferred_locale: string; consent_whatsapp: boolean; consent_sms: boolean; consent_email: boolean };

/**
 * Writes one outbox row per channel the patient agreed to, inside the caller's transaction, so a message can never
 * describe a booking that was rolled back. Bodies carry a reference and a time and never any clinical detail.
 */
export async function enqueue(tx: Tx, p: Patient, template: Template, params: Record<string, string>, appointmentId?: string) {
  const locale: Locale = isLocale(p.preferred_locale) ? p.preferred_locale : "en";
  const body = fill(messages(locale).notify[template], params);
  const channels = [
    p.consent_whatsapp && { channel: "whatsapp", recipient: p.phone },
    p.consent_sms && { channel: "sms", recipient: p.phone },
    p.consent_email && p.email && { channel: "email", recipient: p.email },
  ].filter(Boolean) as { channel: string; recipient: string }[];
  const base = { patient_id: p.id, appointment_id: appointmentId ?? null, template, locale, body, params: tx.json(Object.values(params)) };
  if (!channels.length) {
    await tx`insert into notifications ${tx({ ...base, channel: "whatsapp", recipient: p.phone, status: "skipped", error: "Patient has not agreed to messages" })}`;
    return [];
  }
  const ids: string[] = [];
  for (const c of channels) {
    const [r] = await tx`insert into notifications ${tx({ ...base, ...c, status: "queued" })} returning id`;
    ids.push(r.id);
  }
  return ids;
}

/** Delivers queued rows. In demo mode this only marks them simulated; no provider code runs at all. */
export async function dispatch(ids?: string[]) {
  // A crash between claiming and sending leaves the outcome unknown. Do not resend: a duplicate is worse than asking staff to check.
  await sql`update notifications set status = 'failed', error = 'Interrupted while sending. Check with the patient.' where status = 'sending' and updated_at < now() - interval '10 minutes'`;
  const rows = await sql`
    update notifications set attempts = attempts + 1, updated_at = now(), status = ${isDemo() ? "simulated" : "sending"}
    where id in (select id from notifications where status = 'queued' and attempts < 4 ${ids ? sql`and id in ${sql(ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])}` : sql``} order by created_at limit 50 for update skip locked)
    returning *`;
  if (isDemo()) return rows.length;
  for (const n of rows) {
    const r = await (n.channel === "whatsapp" ? sendWhatsApp(n as never) : n.channel === "sms" ? sendSms(n as never) : sendEmail(n as never)).catch((e: Error) => ({ error: e.message, retry: true, id: undefined }));
    if (r.error) await sql`update notifications set status = ${r.retry && n.attempts < 4 ? "queued" : "failed"}, error = ${r.error.slice(0, 500)}, updated_at = now() where id = ${n.id}`;
    else await sql`update notifications set status = 'sent', provider_id = ${r.id ?? null}, sent_at = now(), error = null where id = ${n.id}`;
  }
  return rows.length;
}
