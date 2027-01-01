import { notFound } from "next/navigation";
import { z } from "zod";
import { Head, KV, More, Panel } from "@/components/admin/bits";
import { ResourceForm } from "@/components/admin/resource-form";
import { requireStaff } from "@/lib/auth";
import { signedDocUrl } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { refOptions } from "@/lib/list";
import { showPhone } from "@/lib/phone";
import { getResource } from "@/lib/resources";
import { fmtDateTime, istDate } from "@/lib/time";
type P = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<Record<string, string>> };
export async function generateMetadata({ params }: P) { const { resource, id } = await params, r = getResource(resource); return { title: r ? `${id === "new" ? "Add" : "Edit"} ${r.one}` : "Not found" }; }
export default async function Page({ params }: P) {
  const { resource, id } = await params, r = getResource(resource), isNew = id === "new";
  if (!r?.fields || (isNew ? !r.create : !r.edit)) notFound();
  await requireStaff(r.write ?? r.cap);
  const [row] = isNew ? [] : z.uuid().safeParse(id).success ? await sql`select * from ${sql(r.table)} where id = ${id}` : [];
  if (!isNew && !row) notFound();
  const refs = Object.fromEntries(await Promise.all(r.fields.filter((f) => f.type === "ref").map(async (f) => [f.key, await refOptions(f.ref!)])));
  const preset = isNew ? Object.fromEntries(r.fields.filter((f) => f.type === "date" && f.required).map((f) => [f.key, istDate()])) : row;
  return <div className="max-w-4xl"><Head title={`${isNew ? "Add" : "Edit"} ${r.one}`} lead={r.lead}><More href={`/admin/r/${resource}`}>Back to {r.title.toLowerCase()}</More></Head>
    {resource === "messages" && <Panel className="mb-6"><KV rows={[["Reference", row.reference], ["Received", fmtDateTime(row.created_at)], ["From", row.name], ["Phone", row.phone && <a className="link" href={`tel:${row.phone}`}>{showPhone(row.phone)}</a>], ["Email", row.email], ["Rating", row.rating && `${row.rating} of 5`], ["Message", row.body]]} /></Panel>}
    {resource === "privacy-requests" && <Panel className="mb-6"><KV rows={[["Received", fmtDateTime(row.created_at)], ["Request", row.kind.replace("_", " ")], ["Details", row.details], ["Patient", <More key="p" href={`/admin/patients/${row.patient_id}`}>Open the patient’s record</More>]]} /></Panel>}
    {row?.file_id && (resource === "documents" || resource === "gallery") && <p className="mb-5"><a className="link" href={signedDocUrl("file", row.file_id)} target="_blank" rel="noopener">Open the current file</a></p>}
    <Panel><ResourceForm slug={resource} id={isNew ? null : id} fields={r.fields} row={preset && JSON.parse(JSON.stringify(Object.fromEntries(r.fields.map((f) => [f.key, preset[f.key]]))))} refs={refs} one={r.one} remove={r.remove} /></Panel></div>;
}
