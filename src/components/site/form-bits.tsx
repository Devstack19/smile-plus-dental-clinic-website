"use client";
import type { Messages } from "@/i18n";
export function Field({ id, label, error, hint, optional, children }: { id: string; label: string; error?: string; hint?: string; optional?: string; children: (a: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string; className: string }) => React.ReactNode }) {
  const by = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ");
  return <div className="field"><label htmlFor={id}>{label}{optional && <span className="font-normal text-ink-soft"> ({optional})</span>}</label>{children({ id, className: "input", ...(error ? { "aria-invalid": true } : {}), ...(by ? { "aria-describedby": by } : {}) })}{hint && <p id={`${id}-h`} className="hint">{hint}</p>}{error && <p id={`${id}-e`} className="err">{error}</p>}</div>;
}
export const errText = (m: Messages, c?: string) => (c ? m.errors[c as keyof Messages["errors"]] ?? m.errors.generic : undefined);
