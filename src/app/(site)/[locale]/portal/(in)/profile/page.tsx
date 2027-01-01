import { PasswordForm, ProfileForm } from "@/components/portal/forms";
import { requirePatient } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ctx, pageMeta, type PageProps } from "@/lib/page";
import { showPhone } from "@/lib/phone";
export const generateMetadata = pageMeta("/portal/profile", (m) => ({ title: m.portal.nav.profile, lead: m.portal.loginLead }), { index: false });
export default async function Page({ params }: PageProps) {
  const { l, m } = await ctx(params), u = await requirePatient(l);
  const [p] = await sql`select name, phone, email, address, emergency_contact, preferred_locale, consent_whatsapp, consent_sms, consent_email from patients where id = ${u.patient_id}`;
  return <><h1 className="mb-6 text-4xl">{m.portal.nav.profile}</h1><ProfileForm m={m} p={{ ...p, phone: showPhone(p.phone) } as never} /><h2 className="mb-5 mt-14 text-2xl">{m.portal.profile.password}</h2><PasswordForm m={m} /></>;
}
