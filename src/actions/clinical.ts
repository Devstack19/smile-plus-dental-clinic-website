"use server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { randomCode, sha256 } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { saveFile, type Category } from "@/lib/files";
import { toPaise } from "@/lib/money";
import { documentNumber } from "@/lib/payments";
import { can } from "@/lib/permissions";
import { istDate } from "@/lib/time";
import { conditions, procedures, surfacesFor, toothSet } from "@/lib/teeth";
import type { Out } from "./auth";
import { Problem, staff } from "./staff-core";
const ok = (s: unknown) => z.uuid().safeParse(s).success;
const S = (f: FormData, k: string, max = 5000) => { const v = String(f.get(k) ?? "").trim(); if (v.length > max) throw new Problem("", { [k]: `Use at most ${max} characters.` }); return v || null; };
const D = (f: FormData, k: string) => { const v = S(f, k); if (v && !z.iso.date().safeParse(v).success) throw new Problem("", { [k]: "Enter a valid date." }); return v; };
async function patient(id: string) { const [p] = ok(id) ? await sql`select * from patients where id = ${id}` : []; if (!p) throw new Problem("This patient no longer exists."); return p; }

// ── Visit notes ──
export async function saveVisit(patientId: string, visitId: string | null, _: Out | null, f: FormData): Promise<Out> {
  return staff("clinical.write", async (u) => {
    await patient(patientId);
    const v = { visit_date: D(f, "visit_date") ?? istDate(), chief_complaint: S(f, "chief_complaint"), examination: S(f, "examination"), diagnosis: S(f, "diagnosis"), recommendations: S(f, "recommendations"), procedure_done: S(f, "procedure_done"), follow_up_on: D(f, "follow_up_on"), updated_at: new Date() };
    if (v.visit_date > istDate()) throw new Problem("", { visit_date: "A visit cannot be in the future." });
    if (!v.chief_complaint && !v.examination) throw new Problem("", { chief_complaint: "Write the reason for the visit or the examination." });
    if (v.follow_up_on && v.follow_up_on <= v.visit_date) throw new Problem("", { follow_up_on: "The follow-up must be after the visit." });
    // Only the dentist who began a draft can change it.
    const [r] = visitId ? await sql`update visits set ${sql(v)} where id = ${visitId} and patient_id = ${patientId} and status = 'draft' and doctor_id = ${u.doctor_id} returning id` : await sql`insert into visits ${sql({ ...v, patient_id: patientId, doctor_id: u.doctor_id!, created_by: u.id })} returning id`;
    if (!r) throw new Problem("Only the dentist who wrote a draft can change it, and only before it is approved.");
    await audit(u, visitId ? "updated draft" : "wrote draft", "visit note", r.id);
    return { ok: true, message: "Draft saved. It becomes part of the record when you approve it.", to: `/admin/patients/${patientId}?tab=notes` };
  });
}
export async function approveVisit(id: string, share: boolean): Promise<Out> {
  return staff("clinical.write", async (u) => {
    const [r] = ok(id) ? await sql`update visits set status = 'approved', approved_by = ${u.id}, approved_at = now(), approved_name = ${u.name}, shared_with_patient = ${share} where id = ${id} and status = 'draft' and doctor_id = ${u.doctor_id} returning id` : [];
    if (!r) throw new Problem("Only the dentist who wrote this note can approve it.");
    await audit(u, "approved", "visit note", id, { shared: share });
    return { ok: true, message: share ? "Approved and shared with the patient." : "Approved." };
  });
}
export async function shareVisit(id: string, share: boolean): Promise<Out> {
  return staff("clinical.write", async (u) => { const [r] = ok(id) ? await sql`update visits set shared_with_patient = ${share} where id = ${id} and status = 'approved' returning id` : []; if (!r) throw new Problem("Approve the note first."); await audit(u, share ? "shared" : "stopped sharing", "visit note", id); return { ok: true, message: share ? "The patient can now read this summary." : "The patient can no longer read this summary." }; });
}
export async function amendVisit(id: string): Promise<Out> {
  return staff("clinical.write", async (u) => {
    const [v] = ok(id) ? await sql`select * from visits where id = ${id} and status = 'approved'` : [];
    if (!v) throw new Problem("Only an approved note can be amended.");
    const [r] = await sql`insert into visits ${sql({ patient_id: v.patient_id, doctor_id: u.doctor_id!, visit_date: v.visit_date, chief_complaint: v.chief_complaint, examination: v.examination, diagnosis: v.diagnosis, recommendations: v.recommendations, procedure_done: v.procedure_done, follow_up_on: v.follow_up_on, amends_id: id, created_by: u.id })} returning id`;
    await audit(u, "began amendment", "visit note", r.id);
    return { ok: true, message: "An amendment has been started. The original note is unchanged.", to: `/admin/patients/${v.patient_id}?tab=notes&edit=${r.id}` };
  });
}
export async function deleteDraftVisit(id: string): Promise<Out> {
  return staff("clinical.write", async (u) => { const [r] = ok(id) ? await sql`delete from visits where id = ${id} and status = 'draft' and doctor_id = ${u.doctor_id} returning patient_id` : []; if (!r) throw new Problem("Only your own drafts can be deleted."); await audit(u, "deleted draft", "visit note", id); return { ok: true, message: "Draft deleted.", to: `/admin/patients/${r.patient_id}?tab=notes` }; });
}

// ── Tooth chart ──
const tooth = z.object({ tooth: z.number().int().refine((t) => toothSet.has(t)), condition: z.enum(Object.keys(conditions) as [string, ...string[]]), status: z.enum(["observed", "planned", "in_progress", "completed"]), procedure: z.string().max(80), surfaces: z.array(z.string().length(1)).max(5), note: z.string().max(500) });
export async function recordTooth(patientId: string, input: z.input<typeof tooth>): Promise<Out> {
  return staff("clinical.write", async (u) => {
    await patient(patientId);
    const v = tooth.safeParse(input);
    if (!v.success) throw new Problem("Choose a condition and a status.");
    const d = v.data;
    if (d.procedure && !procedures.includes(d.procedure)) throw new Problem("Choose a procedure from the list.");
    if (d.status !== "observed" && !d.procedure) throw new Problem("Choose the procedure that is planned or done.");
    const allowed = surfacesFor(d.tooth).map(([k]) => k);
    const [r] = await sql`insert into tooth_records ${sql({ patient_id: patientId, tooth: d.tooth, condition: d.condition, status: d.status, procedure: d.procedure || null, surfaces: d.surfaces.filter((x) => allowed.includes(x)), note: d.note.trim() || null, recorded_by: u.id, recorded_name: u.name })} returning id`;
    await audit(u, "recorded", "tooth chart", r.id, { tooth: d.tooth });
    return { ok: true, message: `Tooth ${d.tooth} recorded.` };
  });
}
export async function voidTooth(id: string, reason: string): Promise<Out> {
  return staff("clinical.write", async (u) => { if (!reason.trim()) throw new Problem("Give a reason."); const [r] = ok(id) ? await sql`update tooth_records set voided_at = now(), voided_reason = ${reason.slice(0, 300)} where id = ${id} and voided_at is null returning tooth` : []; if (!r) throw new Problem("This entry has already been struck out."); await audit(u, "struck out", "tooth chart", id); return { ok: true, message: "Entry struck out. It stays visible in the history." }; });
}

// ── History, alerts, consents, files ──
const H = ["conditions", "allergies", "medications", "previous_procedures", "dental_history", "tobacco", "pregnancy"] as const;
export async function saveHistory(patientId: string, _: Out | null, f: FormData): Promise<Out> {
  return staff("clinical.write", async (u) => {
    await patient(patientId); const v = Object.fromEntries(H.map((k) => [k, S(f, k, 2000)]));
    if (!Object.values(v).some(Boolean)) throw new Problem("", { conditions: "Write at least one answer. Use “None” where the patient has none." });
    const [r] = await sql`insert into medical_histories ${sql({ ...v, patient_id: patientId, source: "staff", created_by: u.id, reviewed_by: u.id, reviewed_at: new Date() })} returning id`;
    await audit(u, "recorded", "medical history", r.id); return { ok: true, message: "Medical history saved." };
  });
}
export async function reviewHistory(id: string): Promise<Out> { return staff("clinical.write", async (u) => { const [r] = ok(id) ? await sql`update medical_histories set reviewed_by = ${u.id}, reviewed_at = now() where id = ${id} and reviewed_at is null returning id` : []; if (!r) throw new Problem("This has already been reviewed."); await audit(u, "reviewed", "medical history", id); return { ok: true, message: "Marked as reviewed." }; }); }
export async function saveAlert(patientId: string, _: Out | null, f: FormData): Promise<Out> { return staff("clinical.write", async (u) => { await patient(patientId); await sql`update patients set medical_alert = ${S(f, "medical_alert", 200)}, updated_at = now() where id = ${patientId}`; await audit(u, "changed medical alert", "patient", patientId); return { ok: true, message: "Alert saved." }; }); }
export async function saveConsent(patientId: string, _: Out | null, f: FormData): Promise<Out> {
  return staff("patients", async (u) => {
    await patient(patientId);
    const kind = z.enum(["procedure", "privacy", "communication", "photography"]).safeParse(f.get("kind")), method = z.enum(["paper", "digital"]).safeParse(f.get("method")), subject = S(f, "subject", 300), signed_name = S(f, "signed_name", 120);
    const e: Record<string, string> = {}; if (!kind.success) e.kind = "Choose one."; if (!method.success) e.method = "Choose one."; if (!subject) e.subject = "Please fill this in."; if (!signed_name) e.signed_name = "Please fill this in.";
    if (Object.keys(e).length) throw new Problem("", e);
    if (kind.data === "procedure" && !can(u, "clinical.write")) throw new Problem("The dentist who explained the procedure must record this consent.");
    await sql.begin(async (tx) => {
      const up = f.get("file"), file_id = up instanceof File && up.size ? await saveFile(up, { category: "consent", patientId, label: subject!, userId: u.id }, tx) : null;
      const [r] = await tx`insert into consents ${tx({ patient_id: patientId, kind: kind.data!, method: method.data!, subject: subject!, signed_name: signed_name!, relation: S(f, "relation", 60) ?? "self", explained: S(f, "explained", 2000), file_id, recorded_by: u.id })} returning id`;
      await audit(u, "recorded", "consent", r.id, undefined, tx);
    });
    return { ok: true, message: "Consent recorded." };
  });
}
export async function withdrawConsent(id: string): Promise<Out> { return staff("patients", async (u) => { const [r] = ok(id) ? await sql`update consents set withdrawn_at = now() where id = ${id} and withdrawn_at is null returning id` : []; if (!r) throw new Problem("Already withdrawn."); await audit(u, "withdrew", "consent", id); return { ok: true, message: "Withdrawal recorded." }; }); }
export async function uploadFile(patientId: string, _: Out | null, f: FormData): Promise<Out> {
  return staff("clinical.write", async (u) => {
    await patient(patientId); const cat = z.enum(["xray", "photo", "document"]).safeParse(f.get("category")), up = f.get("file");
    if (!cat.success) throw new Problem("", { category: "Choose one." }); if (!(up instanceof File) || !up.size) throw new Problem("", { file: "Choose a file." });
    const id = await saveFile(up, { category: cat.data as Category, patientId, label: S(f, "label", 120) ?? undefined, shared: f.has("shared"), userId: u.id });
    await audit(u, "uploaded", "clinical file", id, { category: cat.data }); return { ok: true, message: "File stored." };
  });
}
export async function shareFile(id: string, share: boolean): Promise<Out> { return staff("clinical.write", async (u) => { const [r] = ok(id) ? await sql`update files set shared_with_patient = ${share} where id = ${id} and patient_id is not null returning id` : []; if (!r) throw new Problem("This file no longer exists."); await audit(u, share ? "shared" : "stopped sharing", "clinical file", id); return { ok: true, message: share ? "The patient can now download this file." : "The patient can no longer see this file." }; }); }

// ── Treatment plans ──
const planItems = z.array(z.object({ description: z.string().trim().min(1).max(200), tooth: z.string().max(20).optional(), cost: z.number().min(0).max(1e7) })).min(1).max(30);
export async function savePlan(patientId: string, p: { title: string; details: string; items: { description: string; tooth?: string; cost: number }[] }): Promise<Out> {
  return staff("clinical.write", async (u) => {
    await patient(patientId); const items = planItems.safeParse(p.items); if (!p.title.trim()) throw new Problem("Give the plan a title."); if (!items.success) throw new Problem("Each line needs a description and a cost of zero or more.");
    const [r] = await sql`insert into treatment_plans ${sql({ patient_id: patientId, doctor_id: u.doctor_id!, title: p.title.trim().slice(0, 200), details: p.details.trim().slice(0, 5000) || null, items: sql.json(items.data.map((i) => ({ ...i, cost: toPaise(i.cost) }))) })} returning id`;
    await audit(u, "drafted", "treatment plan", r.id); return { ok: true, message: "Draft plan saved. The patient sees it after you approve it." };
  });
}
export async function planStatus(id: string, to: "approved" | "completed" | "delete"): Promise<Out> {
  return staff("clinical.write", async (u) => {
    const [r] = !ok(id) ? [] : to === "delete" ? await sql`delete from treatment_plans where id = ${id} and status = 'draft' and doctor_id = ${u.doctor_id} returning id` : to === "approved" ? await sql`update treatment_plans set status = 'approved', approved_by = ${u.id}, approved_at = now() where id = ${id} and status = 'draft' and doctor_id = ${u.doctor_id} returning id` : await sql`update treatment_plans set status = 'completed' where id = ${id} and status in ('approved','accepted') returning id`;
    if (!r) throw new Problem("Only the dentist who wrote this draft can do that."); await audit(u, to === "delete" ? "deleted draft" : to, "treatment plan", id); return { ok: true, message: { approved: "Approved. The patient can now answer it in the portal.", completed: "Plan marked as completed.", delete: "Draft deleted." }[to] };
  });
}

// ── Prescriptions ──
const item = z.object({ medicine: z.string().trim().min(1).max(200), strength: z.string().trim().max(60).optional(), dose: z.string().trim().max(120).optional(), frequency: z.string().trim().max(120).optional(), duration: z.string().trim().max(120).optional(), instructions: z.string().trim().max(300).optional() });
const rx = z.object({ rx_date: z.iso.date(), clinical_notes: z.string().trim().max(3000), advice: z.string().trim().max(3000), follow_up_on: z.union([z.literal(""), z.iso.date()]), items: z.array(item).max(20) });
export type RxInput = z.input<typeof rx>;
export async function newPrescription(patientId: string): Promise<Out> {
  return staff("clinical.write", async (u) => sql.begin(async (tx) => { await patient(patientId); const [r] = await tx`insert into prescriptions ${tx({ rx_no: await documentNumber(tx, "RX"), patient_id: patientId, doctor_id: u.doctor_id!, rx_date: istDate(), created_by: u.id })} returning id`; await audit(u, "began", "prescription", r.id, undefined, tx); return { ok: true, to: `/admin/prescriptions/${r.id}` }; }));
}
export async function savePrescription(id: string, input: RxInput, approve: boolean): Promise<Out> {
  return staff("clinical.write", async (u) => {
    const v = rx.safeParse(input); if (!v.success) throw new Problem(v.error.issues[0].path[0] === "items" ? "Every medicine line needs a name." : "Check the dates and the length of the text.");
    if (v.data.rx_date > istDate()) throw new Problem("A prescription cannot be dated in the future.");
    return sql.begin(async (tx) => {
      const [r] = ok(id) ? await tx`select r.*, d.registration_number, d.registration_verified from prescriptions r join doctors d on d.id = r.doctor_id where r.id = ${id} for update of r` : [];
      if (!r || r.status !== "draft" || r.doctor_id !== u.doctor_id) throw new Problem("Only the dentist who began this draft can change or approve it.");
      await tx`update prescriptions set ${tx({ rx_date: v.data.rx_date, clinical_notes: v.data.clinical_notes || null, advice: v.data.advice || null, follow_up_on: v.data.follow_up_on || null, items: tx.json(v.data.items) })} where id = ${id}`;
      if (!approve) { await audit(u, "updated draft", "prescription", id, undefined, tx); return { ok: true, message: "Draft saved." }; }
      if (!v.data.items.length && !v.data.advice) throw new Problem("Add a medicine or advice before approving.");
      if (!r.registration_number || (!r.registration_verified && !isDemo())) throw new Problem("Your registration number has not been verified. An administrator can confirm it under Dentists.");
      if (r.version > 1) await tx`update prescriptions set status = 'superseded' where rx_no = ${r.rx_no} and status = 'approved'`;
      await tx`update prescriptions set status = 'approved', approved_by = ${u.id}, approved_at = now(), approved_name = ${u.name}, registration_snapshot = ${r.registration_number} where id = ${id}`;
      await audit(u, "approved", "prescription", id, { version: r.version }, tx);
      return { ok: true, message: "Approved. Print it and sign by hand." };
    });
  });
}
export async function revisePrescription(id: string): Promise<Out> {
  return staff("clinical.write", async (u) => sql.begin(async (tx) => {
    const [r] = ok(id) ? await tx`select * from prescriptions where id = ${id} and status = 'approved'` : []; if (!r) throw new Problem("Only the current approved version can be revised.");
    const [open] = await tx`select id from prescriptions where rx_no = ${r.rx_no} and status = 'draft'`; if (open) return { ok: true, message: "A new version is already in progress.", to: `/admin/prescriptions/${open.id}` };
    const [{ v }] = await tx`select max(version) + 1 as v from prescriptions where rx_no = ${r.rx_no}`;
    const [n] = await tx`insert into prescriptions ${tx({ rx_no: r.rx_no, version: v, patient_id: r.patient_id, doctor_id: u.doctor_id!, rx_date: istDate(), clinical_notes: r.clinical_notes, advice: r.advice, follow_up_on: null, items: tx.json(r.items), created_by: u.id })} returning id`;
    await audit(u, "began version", "prescription", n.id, { version: v }, tx); return { ok: true, message: `Version ${v} started. Version ${r.version} stays valid until you approve the new one.`, to: `/admin/prescriptions/${n.id}` };
  }));
}
export async function discardPrescription(id: string): Promise<Out> { return staff("clinical.write", async (u) => { const [r] = ok(id) ? await sql`delete from prescriptions where id = ${id} and status = 'draft' and doctor_id = ${u.doctor_id} returning patient_id` : []; if (!r) throw new Problem("Only your own drafts can be deleted."); await audit(u, "deleted draft", "prescription", id); return { ok: true, message: "Draft deleted.", to: `/admin/patients/${r.patient_id}?tab=prescriptions` }; }); }

// ── Portal access, archive, erasure ──
export async function issueInvite(patientId: string): Promise<Out & { code?: string }> {
  let code = "";
  const r = await staff("patients", async (u) => {
    const p = await patient(patientId); if (p.archived_at) throw new Problem("This patient is archived.");
    code = randomCode(8);
    await sql.begin(async (tx) => { await tx`update portal_invites set expires_at = now() where patient_id = ${patientId} and used_at is null`; await tx`insert into portal_invites ${tx({ patient_id: patientId, code_hash: sha256(code), expires_at: new Date(Date.now() + 48 * 36e5), created_by: u.id })}`; await audit(u, "issued portal code", "patient", patientId, undefined, tx); });
  });
  return r.ok ? { ...r, code: `${code.slice(0, 4)}-${code.slice(4)}` } : r;
}
export async function revokePortal(patientId: string): Promise<Out> { return staff("patients", async (u) => { await patient(patientId); await sql`delete from sessions where user_id in (select id from users where patient_id = ${patientId})`; await sql`update users set active = false where patient_id = ${patientId}`; await audit(u, "closed portal", "patient", patientId); return { ok: true, message: "Portal access closed." }; }); }
export async function archivePatient(id: string, archive: boolean): Promise<Out> { return staff("patients", async (u) => { await patient(id); await sql`update patients set archived_at = ${archive ? new Date() : null} where id = ${id}`; if (archive) await sql`update users set active = false where patient_id = ${id}`; await audit(u, archive ? "archived" : "restored", "patient", id); return { ok: true, message: archive ? "Patient archived." : "Patient restored." }; }); }
/** Irreversible. Needs an administrator, a typed patient number, and no record inside the statutory retention period. */
export async function erasePatient(id: string, typed: string): Promise<Out> {
  return staff("compliance", async (u) => {
    const p = await patient(id); if (typed.trim().toUpperCase() !== p.patient_no) throw new Problem(`Type ${p.patient_no} exactly to confirm.`);
    const [k] = await sql`select greatest((select max(visit_date) from visits where patient_id = ${id}), (select max(rx_date) from prescriptions where patient_id = ${id}), (select max(created_at)::date from files where patient_id = ${id}), (select max((starts_at at time zone 'Asia/Kolkata')::date) from appointments where patient_id = ${id} and status = 'completed')) as last, (select count(*)::int from invoices where patient_id = ${id} and status = 'issued') as bills`;
    const keepUntil = k.last && `${+k.last.slice(0, 4) + 3}${k.last.slice(4)}`;
    if (keepUntil && keepUntil > istDate()) throw new Problem(`Clinical records must be kept for at least three years. The earliest erasure date for this patient is ${keepUntil}.`);
    if (k.bills) throw new Problem("This patient has invoices that accounting rules may require you to keep. Ask your accountant, then void them first.");
    await sql.begin(async (tx) => { await tx`select set_config('app.erasure', 'on', true)`; await tx`delete from patients where id = ${id}`; await audit(u, "erased", "patient", id, undefined, tx); });
    return { ok: true, message: "The patient’s record has been erased.", to: "/admin/r/patients" };
  });
}
