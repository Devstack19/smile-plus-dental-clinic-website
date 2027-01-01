"use client";
import { enterDemo, resetDemo, staffCode, staffLogin } from "@/actions/auth";
import { ActionButton, AField, AForm } from "./ui";
export const LoginForm = ({ step }: { step: "password" | "code" }) => step === "code"
  ? <AForm action={staffCode} submit="Verify" className="grid gap-5"><AField f={{ key: "code", label: "6-digit code from your authenticator app", type: "text", required: true }} /></AForm>
  : <AForm action={staffLogin} submit="Sign in" className="grid gap-5"><AField f={{ key: "email", label: "Email", type: "email", required: true }} /><div className="field"><label htmlFor="f-password">Password</label><input id="f-password" name="password" type="password" className="input" autoComplete="current-password" /></div></AForm>;
export const EnterDemo = ({ role, label }: { role: string; label: string }) => <ActionButton className="btn btn-metal" action={() => { const f = new FormData(); f.set("role", role); return enterDemo(null, f); }}>{label}</ActionButton>;
export const UnlockDemo = () => <AForm action={enterDemo} submit="Continue" className="grid max-w-sm gap-5"><input type="hidden" name="role" value="unlock" /><AField f={{ key: "code", label: "Access code", type: "text", required: true }} /></AForm>;
export const ResetDemo = () => <ActionButton action={() => resetDemo()} confirm={{ title: "Reset the demonstration?", text: "Everything entered during the presentation is removed and the original fictional records return.", yes: "Reset data" }}>Reset demonstration data</ActionButton>;
