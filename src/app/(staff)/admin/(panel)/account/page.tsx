import { Head, Panel } from "@/components/admin/bits";
import { Mfa, PasswordChange } from "@/components/admin/system-forms";
import { requireStaff } from "@/lib/auth";
import { isDemo } from "@/lib/env";
export const metadata = { title: "Account" };
export default async function Page() { const u = await requireStaff(); return <><Head title={u.name} lead={u.email} />{isDemo() ? <Panel className="max-w-2xl"><p>Demonstration accounts have no password or two-step sign-in. On the live system this page changes the password and sets up an authenticator app.</p></Panel> : <div className="grid gap-6 xl:grid-cols-2"><Panel title="Password"><PasswordChange /></Panel><Panel title="Two-step sign-in"><Mfa on={u.mfa_enabled} /></Panel></div>}</>; }
