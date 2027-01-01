import { notFound } from "next/navigation";
import { z } from "zod";
import { Head, KV, More, Panel, Pill } from "@/components/admin/bits";
import { ReviseRx, RxEditor } from "@/components/admin/clinical-forms";
import { Icon } from "@/components/ui/icons";
import { requireStaff } from "@/lib/auth";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import type { RxItem } from "@/lib/pdf/types";
import { can } from "@/lib/permissions";
import { fmtDate, fmtDateTime } from "@/lib/time";
export const metadata = { title: "Prescription" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireStaff("clinical.read"), { id } = await params;
  const [r] = z.uuid().safeParse(id).success ? await sql`select r.*, p.name as patient, p.patient_no, p.medical_alert, d.name as doctor, d.registration_number, d.registration_verified from prescriptions r join patients p on p.id = r.patient_id join doctors d on d.id = r.doctor_id where r.id = ${id}` : []; if (!r) notFound();
  const versions = await sql`select id, version, status, created_at from prescriptions where rx_no = ${r.rx_no} order by version desc`, [h] = await sql`select allergies, medications from medical_histories where patient_id = ${r.patient_id} order by created_at desc limit 1`, mine = r.status === "draft" && u.doctor_id === r.doctor_id, L = { draft: "Draft", approved: "Approved", superseded: "Replaced" }[r.status as string];
  return <><Head title={`${r.rx_no}, version ${r.version}`} lead={<Pill s={r.status} label={L} />}><a className="btn btn-line btn-sm" href={signedDocUrl("prescription", id)} target="_blank" rel="noopener"><Icon name="download" size={18} />{r.status === "draft" ? "Preview PDF" : "Open PDF"}</a>{r.status === "approved" && can(u, "clinical.write") && <ReviseRx id={id} />}</Head>
    {r.medical_alert && <p role="note" className="mb-5 flex gap-3 rounded-xl bg-danger px-5 py-3 text-lg font-semibold text-white"><Icon name="alert" className="mt-0.5 shrink-0" />{r.medical_alert}</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]"><Panel>{mine ? <RxEditor id={id} initial={{ rx_date: r.rx_date, clinical_notes: r.clinical_notes ?? "", advice: r.advice ?? "", follow_up_on: r.follow_up_on ?? "", items: r.items }} /> : <><KV rows={[["Date", fmtDate(r.rx_date)], ["Clinical notes", r.clinical_notes], ["Advice", r.advice], ["Follow-up", r.follow_up_on && fmtDate(r.follow_up_on)], ["Approved by", r.approved_at && `${r.approved_name}, ${fmtDateTime(r.approved_at)}`]]} /><h2 className="mb-2 mt-6 text-xl">Medicines</h2><ol className="list-decimal space-y-3 pl-5">{(r.items as RxItem[]).map((i, n) => <li key={n}><strong>{i.medicine}{i.strength && `, ${i.strength}`}</strong><br />{[i.dose, i.frequency, i.duration].filter(Boolean).join(", ")}{i.instructions && <span className="block text-ink-soft">{i.instructions}</span>}</li>)}</ol></>}</Panel>
      <div className="grid content-start gap-6"><Panel title="Patient"><KV rows={[["Name", <More key="p" href={`/admin/patients/${r.patient_id}?tab=prescriptions`}>{r.patient}, {r.patient_no}</More>], ["Allergies", h?.allergies ?? "Not recorded"], ["Current medicines", h?.medications ?? "Not recorded"]]} /></Panel><Panel title="Dentist"><KV rows={[["Name", r.doctor], ["Registration", r.registration_snapshot ?? r.registration_number ?? "Not recorded"], ["Certificate checked", r.registration_verified ? "Yes" : "No"]]} /></Panel><Panel title="Versions"><ul className="divide-y divide-rule">{versions.map((v) => <li key={v.id} className="flex items-center justify-between py-2">{v.id === id ? <strong>Version {v.version}</strong> : <More href={`/admin/prescriptions/${v.id}`}>Version {v.version}</More>}<Pill s={v.status} label={{ draft: "Draft", approved: "Approved", superseded: "Replaced" }[v.status as string]} /></li>)}</ul></Panel></div></div></>;
}
