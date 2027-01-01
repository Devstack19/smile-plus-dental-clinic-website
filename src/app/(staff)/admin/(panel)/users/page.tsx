import Link from "next/link";
import { z } from "zod";
import { Head, More, Panel, Pill } from "@/components/admin/bits";
import { ResetMfa, UserForm } from "@/components/admin/system-forms";
import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { fmtDateTime } from "@/lib/time";
export const metadata = { title: "Users and roles" };
export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireStaff("users"); const { edit } = await searchParams, rows = await sql`select id, name, email, role, active, mfa_enabled, last_login_at from users where role <> 'patient' order by active desc, name`, cur = z.uuid().safeParse(edit).success ? rows.find((r) => r.id === edit) : undefined, R: Record<string, string> = { admin: "Administrator", dentist: "Dentist", receptionist: "Reception" };
  return <><Head title="Users and roles" lead="Give each person their own account. Shared accounts make the audit log useless." /><div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]"><Panel title="Staff accounts"><ul className="divide-y divide-rule">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><Link href={`?edit=${r.id}`} className="link">{r.name}</Link><span className="block text-ink-soft">{r.email}</span><span className="block text-ink-soft">{r.last_login_at ? `Last signed in ${fmtDateTime(r.last_login_at)}` : "Has not signed in"}{r.mfa_enabled && ", two-step sign-in on"}</span></span><span className="flex gap-2"><Pill s="role" label={R[r.role]} />{!r.active && <Pill s="void" label="Closed" />}</span></li>)}</ul></Panel>
    <div className="grid content-start gap-6"><Panel title={cur ? `Edit ${cur.name}` : "Add an account"} action={cur && <More href="/admin/users">Add instead</More>}><UserForm key={cur?.id ?? "new"} id={cur?.id ?? null} row={cur && { name: cur.name, email: cur.email, role: cur.role, active: cur.active }} />{cur?.mfa_enabled && <div className="mt-5"><ResetMfa id={cur.id} /></div>}</Panel><Panel title="What each role can do"><dl className="space-y-3"><div><dt className="font-semibold">Administrator</dt><dd>Everything except writing or approving clinical records.</dd></div><div><dt className="font-semibold">Dentist</dt><dd>Clinical records, prescriptions, appointments, billing with discounts, stock and reports.</dd></div><div><dt className="font-semibold">Reception</dt><dd>Appointments, registration, billing without discounts, stock and messages. No clinical records.</dd></div></dl></Panel></div></div></>;
}
