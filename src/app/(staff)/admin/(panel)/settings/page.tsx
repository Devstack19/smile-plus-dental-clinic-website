import { Head, KV, More, Panel } from "@/components/admin/bits";
import { BookingSettingsForm, ProfileSettingsForm } from "@/components/admin/system-forms";
import { ResetDemo } from "@/components/admin/login";
import { requireStaff } from "@/lib/auth";
import { isDemo } from "@/lib/env";
import { razorpay } from "@/lib/payments";
import { getBookingSettings, getProfile } from "@/lib/settings";
export const metadata = { title: "Settings" };
export default async function Page() {
  await requireStaff("settings"); const b = await getBookingSettings(), p = await getProfile(), e = process.env, rz = razorpay(), st = (on: unknown) => (isDemo() ? "Simulated in presentation mode" : on ? "Configured" : "Not configured");
  return <><Head title="Settings" /><div className="grid gap-6 xl:grid-cols-2"><Panel title="Online booking"><BookingSettingsForm v={{ ...b }} /></Panel><div className="grid content-start gap-6"><Panel title="Clinic profile"><ProfileSettingsForm v={{ ...p }} /></Panel><Panel title="Connections"><KV rows={[["WhatsApp", st(e.WHATSAPP_PHONE_NUMBER_ID && e.WHATSAPP_ACCESS_TOKEN)], ["SMS", st(e.MSG91_AUTH_KEY && e.MSG91_FLOW_IDS)], ["Email", st(e.RESEND_API_KEY && e.EMAIL_FROM)], ["Online payments", isDemo() ? "Simulated in presentation mode" : rz ? (rz.test ? "Razorpay, test mode" : "Razorpay, live") : "Off"]]} /><p className="hint mt-3">Keys are kept in the hosting environment, never in the database. See the deployment guide.</p></Panel><Panel title="Opening hours and closures"><p className="flex flex-wrap gap-6"><More href="/admin/r/hours">Clinic hours</More><More href="/admin/r/availability">Dentist availability</More><More href="/admin/r/closures">Holidays and blocked time</More></p></Panel>{isDemo() && <Panel title="Presentation mode"><ResetDemo /></Panel>}</div></div></>;
}
