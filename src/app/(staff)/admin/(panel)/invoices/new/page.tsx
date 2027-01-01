import { z } from "zod";
import { InvoiceEditor } from "@/components/admin/billing-forms";
import { Head, More, Panel } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { invoiceFormData } from "@/lib/invoice-form";
import { can } from "@/lib/permissions";
import { istDate } from "@/lib/time";
export const metadata = { title: "New invoice or estimate" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireStaff("billing"), q = await searchParams, ok = (x?: string) => z.uuid().safeParse(x).success;
  const [p] = ok(q.patient) ? await sql`select id, name, phone, patient_no from patients where id = ${q.patient}` : [], [a] = ok(q.appointment) && p ? await sql`select a.doctor_id, t.id, t.name_en, t.price_from, t.tax_percent from appointments a join treatments t on t.id = a.treatment_id where a.id = ${q.appointment} and a.patient_id = ${p.id}` : [], d = await invoiceFormData();
  return <><Head title="New invoice or estimate"><More href="/admin/r/invoices">Back to invoices</More></Head><Panel><InvoiceEditor id={null} patient={p ? ({ ...p } as never) : null} {...d} canDiscount={can(u, "billing.discount")} init={{ kind: "invoice", doctorId: a?.doctor_id ?? "", issueDate: istDate(), dueDate: "", discount: "", discountReason: "", notes: "", items: [{ treatmentId: a?.id ?? "", description: a?.name_en ?? "", tooth: "", quantity: "1", price: a?.price_from ? String(a.price_from / 100) : "", tax: String(a?.tax_percent ?? 0) }] }} /></Panel></>;
}
