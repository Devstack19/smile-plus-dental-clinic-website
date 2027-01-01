import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sql } from "./db";
import { newToken, sha256 } from "./crypto";
import { isHttps } from "./env";
import { can, type Capability, type Role } from "./permissions";

export type SessionUser = { id: string; role: Role; name: string; email: string | null; patient_id: string | null; doctor_id: string | null; mfa_enabled: boolean; session_id: string };

const COOKIE = () => (isHttps() ? "__Host-sp_session" : "sp_session");
const IDLE_MIN = { staff: 60, patient: 30 };
const ABSOLUTE_H = 12;

export async function clientIp() {
  const h = await headers();
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local").trim().slice(0, 64);
}

export async function startSession(userId: string, mfaPending = false) {
  const token = newToken();
  const h = await headers();
  await sql`delete from sessions where expires_at < now()`;
  await sql`insert into sessions (user_id, token_hash, mfa_pending, ip, user_agent, expires_at)
    values (${userId}, ${sha256(token)}, ${mfaPending}, ${await clientIp()}, ${(h.get("user-agent") ?? "").slice(0, 200)}, now() + make_interval(hours => ${ABSOLUTE_H}::int))`;
  (await cookies()).set(COOKIE(), token, { httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/", maxAge: ABSOLUTE_H * 3600 });
}

const load = cache(async () => {
  const token = (await cookies()).get(COOKIE())?.value;
  if (!token) return null;
  const [s] = await sql`
    select s.id as session_id, s.mfa_pending, s.last_seen_at, u.id, u.role, u.name, u.email, u.patient_id, u.mfa_enabled, d.id as doctor_id
    from sessions s join users u on u.id = s.user_id left join doctors d on d.user_id = u.id and d.active
    where s.token_hash = ${sha256(token)} and s.expires_at > now() and u.active
      and s.last_seen_at > now() - make_interval(mins => case when u.role = 'patient' then ${IDLE_MIN.patient}::int else ${IDLE_MIN.staff}::int end::int)`;
  if (!s) return null;
  if (Date.now() - s.last_seen_at.getTime() > 60000) await sql`update sessions set last_seen_at = now() where id = ${s.session_id}`;
  return s as unknown as SessionUser & { mfa_pending: boolean };
});

export async function currentUser(): Promise<SessionUser | null> {
  const s = await load();
  return s && !s.mfa_pending ? s : null;
}
export async function pendingMfaUser() {
  const s = await load();
  return s?.mfa_pending ? s : null;
}
export async function endSession() {
  const c = await cookies();
  const t = c.get(COOKIE())?.value;
  if (t) await sql`delete from sessions where token_hash = ${sha256(t)}`;
  c.set(COOKIE(), "", { httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/", maxAge: 0 });
}

/** Page guards. Every admin page calls requireStaff itself; the layout check alone is not relied upon. */
export async function requireStaff(cap?: Capability): Promise<SessionUser> {
  const u = await currentUser();
  if (!u || u.role === "patient") redirect("/admin/login");
  if (cap && !can(u, cap)) redirect("/admin?denied=1");
  return u;
}
export async function requirePatient(locale: string): Promise<SessionUser & { patient_id: string }> {
  const u = await currentUser();
  if (!u || u.role !== "patient" || !u.patient_id) redirect(`/${locale}/portal/login`);
  return u as SessionUser & { patient_id: string };
}
