"use server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
import { normalisePhone } from "@/lib/phone";
import { getBookingSettings, getProfile, saveSetting } from "@/lib/settings";
import type { Out } from "./auth";
import { Problem, staff } from "./staff-core";

const RANGE: Record<string, [number, number]> = { slotMinutes: [10, 120], minNoticeMinutes: [0, 10080], maxAdvanceDays: [1, 365], changeNoticeHours: [0, 168], maxActivePerPhone: [1, 20] };
export async function saveBookingSettings(_: Out | null, f: FormData): Promise<Out> {
  return staff("settings", async (u) => {
    const e: Record<string, string> = {}, v: Record<string, number | boolean> = { autoConfirm: f.get("autoConfirm") === "true" };
    for (const [k, [lo, hi]] of Object.entries(RANGE)) { const n = Number(f.get(k)); if (!Number.isInteger(n) || n < lo || n > hi || f.get(k) === "") e[k] = `Enter a whole number from ${lo} to ${hi}.`; else v[k] = n; }
    if (Object.keys(e).length) throw new Problem("", e);
    await saveSetting("booking", { ...(await getBookingSettings()), ...v }); await audit(u, "changed", "booking settings", null, v); return { ok: true, message: "Booking settings saved." };
  }, { site: true });
}
export async function saveProfileSettings(_: Out | null, f: FormData): Promise<Out> {
  return staff("settings", async (u) => {
    const phone = normalisePhone(String(f.get("phone"))), email = String(f.get("email") ?? "").trim(), s = (k: string, n: number) => String(f.get(k) ?? "").trim().slice(0, n);
    if (!phone) throw new Problem("", { phone: "Enter a 10-digit Indian mobile number." }); if (email && !z.email().safeParse(email).success) throw new Problem("", { email: "Enter a valid email address." });
    await saveSetting("profile", { ...(await getProfile()), phone, email, grievanceOfficer: s("grievanceOfficer", 200), notice: s("notice", 200), showTraining: f.has("showTraining") }); await audit(u, "changed", "clinic profile"); return { ok: true, message: "Clinic profile saved." };
  }, { site: true });
}
const role = z.enum(["admin", "dentist", "receptionist"]);
export async function saveUser(id: string | null, _: Out | null, f: FormData): Promise<Out> {
  return staff("users", async (u) => {
    if (isDemo()) throw new Problem("Accounts cannot be changed in presentation mode. Roles are entered from the presentation guide.");
    const name = String(f.get("name") ?? "").trim(), email = String(f.get("email") ?? "").trim().toLowerCase(), r = role.safeParse(f.get("role")), pw = String(f.get("password") ?? ""), active = f.has("active"), e: Record<string, string> = {};
    if (name.length < 2 || name.length > 120) e.name = "Enter the full name."; if (!z.email().safeParse(email).success) e.email = "Enter a valid email address."; if (!r.success) e.role = "Choose a role."; if ((!id || pw) && (pw.length < 12 || pw.length > 200)) e.password = "Use at least 12 characters.";
    if (id === u.id && (!active || r.data !== "admin")) e.active = "You cannot remove your own administrator access.";
    if (Object.keys(e).length) throw new Problem("", e);
    const row = { name, email, role: r.data!, active, ...(pw ? { password_hash: await hashPassword(pw), failed_attempts: 0, locked_until: null } : {}) };
    const [s] = id ? await sql`update users set ${sql(row)} where id = ${id} and role <> 'patient' returning id` : await sql`insert into users ${sql(row)} returning id`;
    if (!s) throw new Problem("This account no longer exists."); if (id && id !== u.id) await sql`delete from sessions where user_id = ${id}`;
    await audit(u, id ? "updated" : "created", "user", s.id, { role: r.data, active, passwordSet: !!pw }); return { ok: true, message: id ? "Account saved. That person has been signed out everywhere." : "Account created. Give the person the password in private and ask them to change it.", to: "/admin/users" };
  });
}
export async function resetMfa(id: string): Promise<Out> { return staff("users", async (u) => { if (isDemo()) throw new Problem("Not available in presentation mode."); const [r] = z.uuid().safeParse(id).success ? await sql`update users set mfa_enabled = false, mfa_secret = null where id = ${id} and role <> 'patient' returning id` : []; if (!r) throw new Problem("This account no longer exists."); await sql`delete from sessions where user_id = ${id}`; await audit(u, "reset two-step sign-in", "user", id); return { ok: true, message: "Two-step sign-in removed. Check the person’s identity before you do this." }; }); }
