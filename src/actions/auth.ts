"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import QRCode from "qrcode";
import { audit } from "@/lib/audit";
import { clientIp, endSession, pendingMfaUser, requireStaff, startSession } from "@/lib/auth";
import { base32, decrypt, encrypt, hashPassword, newTotpSecret, safeEqual, sha256, verifyPassword, verifyTotp } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { DEMO, seedDemo } from "@/lib/demo-seed";
import { isDemo } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { cookies } from "next/headers";
import { updateTag } from "next/cache";

export type Out = { ok: boolean; error?: string; fields?: Record<string, string>; message?: string; to?: string };
const err = (error: string): Out => ({ ok: false, error });
const WRONG = "The email or password is not correct.";

export async function staffLogin(_: Out | null, f: FormData): Promise<Out> {
  const email = String(f.get("email") ?? "").trim().toLowerCase().slice(0, 200), pw = String(f.get("password") ?? "").slice(0, 200);
  if (!(await rateLimit(`login:${await clientIp()}`, 15, 900))) return err("Too many attempts. Wait 15 minutes and try again.");
  const [u] = await sql`select id, name, role, password_hash, locked_until, mfa_enabled from users where email = ${email} and role <> 'patient' and active`;
  if (u?.locked_until && u.locked_until > new Date()) return err("This account is locked for 15 minutes after repeated wrong passwords.");
  if (!(await verifyPassword(pw, u?.password_hash ?? null)) || !u) {
    if (u) { await sql`update users set failed_attempts = failed_attempts + 1, locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' end where id = ${u.id}`; await audit(u as never, "failed sign-in", "user", u.id); }
    return err(WRONG);
  }
  await sql`update users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = ${u.id}`;
  await startSession(u.id, u.mfa_enabled);
  await audit(u as never, u.mfa_enabled ? "passed password step" : "signed in", "user", u.id);
  redirect(u.mfa_enabled ? "/admin/login?step=code" : "/admin");
}
export async function staffCode(_: Out | null, f: FormData): Promise<Out> {
  const s = await pendingMfaUser();
  if (!s) redirect("/admin/login");
  if (!(await rateLimit(`mfa:${s.id}`, 6, 900))) return err("Too many attempts. Wait 15 minutes and try again.");
  const [u] = await sql`select mfa_secret from users where id = ${s.id}`;
  const code = String(f.get("code") ?? "").replace(/\D/g, "");
  // Each code works once: a replay within its 30-second life is refused.
  const fresh = await rateLimit(`mfa-used:${s.id}:${sha256(code).slice(0, 16)}`, 1, 120);
  if (!fresh || !verifyTotp(decrypt(Buffer.from(u.mfa_secret, "base64"), "mfa"), code)) return err("That code is not correct. Wait for the next one and try again.");
  await endSession(); await startSession(s.id);
  await audit(s, "signed in", "user", s.id);
  redirect("/admin");
}
export async function staffLogout() { await endSession(); redirect("/admin/login"); }

const strong = (pw: string) => (pw.length < 12 || pw.length > 200 ? "Use at least 12 characters." : null);
export async function staffPassword(_: Out | null, f: FormData): Promise<Out> {
  const u = await requireStaff(), next = String(f.get("next") ?? "");
  if (isDemo()) return err("Demonstration accounts have no password.");
  if (!(await rateLimit(`pw:${u.id}`, 6, 900))) return err("Too many attempts. Wait 15 minutes.");
  const [r] = await sql`select password_hash from users where id = ${u.id}`;
  if (!(await verifyPassword(String(f.get("current") ?? ""), r.password_hash))) return { ok: false, fields: { current: "The current password is not correct." } };
  const weak = strong(next); if (weak) return { ok: false, fields: { next: weak } };
  await sql`update users set password_hash = ${await hashPassword(next)} where id = ${u.id}`;
  await sql`delete from sessions where user_id = ${u.id} and id <> ${u.session_id}`;
  await audit(u, "changed password", "user", u.id);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
/** Step 1: make a secret and show it. Nothing is switched on until a code from the app proves it works. */
export async function mfaBegin(): Promise<{ qr: string; key: string } | null> {
  const u = await requireStaff(); if (isDemo() || u.mfa_enabled) return null;
  const secret = newTotpSecret(), key = base32(secret);
  await sql`update users set mfa_secret = ${encrypt(secret, "mfa").toString("base64")} where id = ${u.id}`;
  return { key, qr: await QRCode.toDataURL(`otpauth://totp/Smile%20Plus:${encodeURIComponent(u.email ?? u.name)}?secret=${key}&issuer=Smile%20Plus`, { margin: 1, width: 220 }) };
}
export async function mfaConfirm(_: Out | null, f: FormData): Promise<Out> {
  const u = await requireStaff();
  const [r] = await sql`select mfa_secret from users where id = ${u.id}`;
  if (!(await rateLimit(`mfa:${u.id}`, 6, 900))) return err("Too many attempts. Wait 15 minutes.");
  if (!r.mfa_secret || !verifyTotp(decrypt(Buffer.from(r.mfa_secret, "base64"), "mfa"), String(f.get("code") ?? "").replace(/\D/g, ""))) return err("That code is not correct.");
  await sql`update users set mfa_enabled = true where id = ${u.id}`; await audit(u, "switched on two-step sign-in", "user", u.id); refresh();
  return { ok: true, message: "Two-step sign-in is on." };
}
export async function mfaOff(_: Out | null, f: FormData): Promise<Out> {
  const u = await requireStaff();
  if (!(await rateLimit(`pw:${u.id}`, 6, 900))) return err("Too many attempts. Wait 15 minutes.");
  const [r] = await sql`select password_hash from users where id = ${u.id}`;
  if (!(await verifyPassword(String(f.get("password") ?? ""), r.password_hash))) return err("The password is not correct.");
  await sql`update users set mfa_enabled = false, mfa_secret = null where id = ${u.id}`; await audit(u, "switched off two-step sign-in", "user", u.id); refresh();
  return { ok: true, message: "Two-step sign-in is off." };
}

// ── Presentation mode. Both actions refuse to run unless the process AND the database are in demo mode. ──
const GATE = "sp_demo";
const demoOpen = async () => { const c = process.env.DEMO_ACCESS_CODE; return !c || (await cookies()).get(GATE)?.value === sha256(`demo:${c}`); };
export async function enterDemo(_: Out | null, f: FormData): Promise<Out> {
  if (!isDemo()) return err("Not available.");
  const code = process.env.DEMO_ACCESS_CODE;
  if (code && !(await demoOpen())) {
    if (!(await rateLimit(`gate:${await clientIp()}`, 10, 900))) return err("Too many attempts. Wait 15 minutes.");
    if (!safeEqual(String(f.get("code") ?? "").trim(), code)) return err("That access code is not correct.");
    (await cookies()).set(GATE, sha256(`demo:${code}`), { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.SITE_URL?.startsWith("https") ?? false, maxAge: 7 * 86400 });
  }
  const role = String(f.get("role"));
  if (role === "unlock") { refresh(); return { ok: true }; }
  const id = { admin: DEMO.admin, dentist: DEMO.dentist, receptionist: DEMO.receptionist, patient: DEMO.patient }[role];
  const [m] = await sql`select value from app_meta where key = 'mode'`;
  if (!id || m?.value !== "demo") return err("Not available.");
  await endSession(); await startSession(id);
  redirect(role === "patient" ? "/en/portal" : "/admin");
}
export async function resetDemo(): Promise<Out> {
  if (!isDemo() || !(await demoOpen())) return err("Not available.");
  if (!(await rateLimit("demo-reset", 6, 300))) return err("The demonstration was reset several times just now. Wait a few minutes.");
  await seedDemo(); updateTag("site"); refresh();
  return { ok: true, message: "Demonstration data has been reset." };
}
export async function demoUnlocked() { return isDemo() && (await demoOpen()); }
