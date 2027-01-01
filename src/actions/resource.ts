"use server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { nextNumber, pgCode, sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { saveFile } from "@/lib/files";
import { refOptions } from "@/lib/list";
import { toPaise } from "@/lib/money";
import { normalisePhone } from "@/lib/phone";
import { getResource, type Field } from "@/lib/resources";
import { isDate } from "@/lib/time";
import type { Out } from "./auth";
import { Problem, staff } from "./staff-core";

async function parse(f: Field, form: FormData): Promise<{ value?: unknown; error?: string; skip?: boolean }> {
  if (f.type === "bool") return { value: form.has(f.key) };
  if (f.type === "file") return { skip: true };
  const v = String(form.get(f.key) ?? "").trim();
  if (!v) return f.required ? { error: "Please fill this in." } : f.type === "number" && f.initial === 0 ? { value: 0 } : { value: null };
  if (f.type === "number") { const n = Number(v); return !Number.isInteger(n) && f.key !== "tax_percent" ? { error: "Enter a whole number." } : !Number.isFinite(n) || Math.abs(n) > 1e9 ? { error: "Enter a number." } : f.min !== undefined && n < f.min ? { error: `Enter ${f.min} or more.` } : f.max !== undefined && n > f.max ? { error: `Enter ${f.max} or less.` } : { value: n }; }
  if (f.type === "money") { const n = Number(v); return !Number.isFinite(n) || n < 0 || n > 1e7 ? { error: "Enter an amount in rupees." } : { value: toPaise(n) }; }
  if (f.type === "date") return isDate(v) ? { value: v } : { error: "Enter a valid date." };
  if (f.type === "time") return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? { value: v } : { error: "Enter a valid time." };
  if (f.type === "select") return Object.hasOwn(f.options ?? {}, v) ? { value: f.key === "weekday" ? Number(v) : v } : { error: "Choose one of the options." };
  if (f.type === "ref") return z.uuid().safeParse(v).success && (await refOptions(f.ref!)).some((o) => o.id === v) ? { value: v } : { error: "Choose one of the options." };
  if (f.type === "email") return z.email().max(200).safeParse(v).success ? { value: v } : { error: "Enter a valid email address." };
  if (f.type === "phone") { const p = normalisePhone(v); return p ? { value: p } : { error: "Enter a 10-digit Indian mobile number." }; }
  const max = f.max ?? (f.type === "textarea" ? 20000 : 500);
  return v.length > max ? { error: `Use at most ${max} characters.` } : { value: v };
}

export async function saveResource(slug: string, id: string | null, _: Out | null, form: FormData): Promise<Out> {
  const r = getResource(slug);
  if (!r?.fields || (id ? !r.edit : !r.create) || (id && !z.uuid().safeParse(id).success)) return { ok: false, error: "Not available." };
  return staff(r.write ?? r.cap, async (u) => {
    const values: Record<string, unknown> = {}, fields: Record<string, string> = {};
    for (const f of r.fields!) {
      if (f.createOnly && id) continue;
      const p = await parse(f, form);
      if (p.error) fields[f.key] = p.error; else if (!p.skip) values[f.key] = p.value;
    }
    if (Object.keys(fields).length) throw new Problem("", fields);

    if (slug === "patients") {
      if (values.consent_email && !values.email) throw new Problem("", { email: "Enter an email address, or untick email messages." });
      values.updated_at = new Date();
      values.consent_updated_at = new Date();
      if (!id) values.is_demo = isDemo();
    }
    if (slug === "doctors" && values.registration_verified && (!values.registration_number || !values.registration_council)) throw new Problem("", { registration_number: "Enter the number and the council before confirming the certificate." });
    if (slug === "documents" && values.public && !values.verified) throw new Problem("", { public: "Check the document against the original before showing it publicly." });
    if (slug === "usage") {
      const n = Number(values.quantity);
      if (!n || (values.kind !== "adjustment" && n < 0)) throw new Problem("", { quantity: "Enter a number above zero." });
      if (values.kind !== "adjustment") values.quantity = -n;
      values.recorded_by = u.name;
    }
    if (slug === "messages" || slug === "privacy-requests") values.resolved_at = ["resolved", "completed", "declined"].includes(String(values.status)) ? new Date() : null;

    try {
      const saved = await sql.begin(async (tx) => {
        for (const f of r.fields!.filter((x) => x.type === "file")) {
          const up = form.get(f.key);
          if (up instanceof File && up.size) values[f.key] = await saveFile(up, { category: f.category!, isPublic: f.category === "gallery", userId: u.id, label: String(values.title ?? values.caption_en ?? "") }, tx);
          else if (!id && slug === "gallery") throw new Problem("", { [f.key]: "Choose a picture." });
        }
        if (slug === "patients" && !id) values.patient_no = `SPD-${String(await nextNumber(tx, "patient")).padStart(5, "0")}`;
        const v = values as Record<string, never>;
        const [row] = id ? await tx`update ${tx(r.table)} set ${tx(v)} where id = ${id} returning id` : await tx`insert into ${tx(r.table)} ${tx(v)} returning id`;
        if (!row) throw new Problem("This record no longer exists.");
        await audit(u, id ? "updated" : "created", r.one, row.id, undefined, tx);
        return row.id as string;
      });
      return { ok: true, message: id ? "Changes saved." : `Saved.`, to: slug === "patients" ? `/admin/patients/${saved}` : `/admin/r/${slug}` };
    } catch (e) { if (pgCode(e) === "23514" && r.checkMessage) throw new Problem(r.checkMessage); throw e; }
  }, { site: r.site });
}
export async function deleteResource(slug: string, id: string): Promise<Out> {
  const r = getResource(slug);
  if (!r?.remove || !z.uuid().safeParse(id).success) return { ok: false, error: "Not available." };
  return staff(r.write ?? r.cap, async (u) => {
    await sql`delete from ${sql(r.table)} where id = ${id}`;
    await audit(u, "deleted", r.one, id);
    return { ok: true, to: `/admin/r/${slug}` };
  }, { site: r.site });
}
