import "server-only";
import { refresh, updateTag } from "next/cache";
import { currentUser, type SessionUser } from "@/lib/auth";
import { BookingError, type BookingErrorCode } from "@/lib/booking";
import { pgCode } from "@/lib/db";
import { UploadError } from "@/lib/files";
import { PaymentError } from "@/lib/payments";
import { can, type Capability } from "@/lib/permissions";
import type { Out } from "./auth";

export class Problem extends Error { constructor(m: string, public fields?: Record<string, string>) { super(m); } }
const BOOKING: Record<BookingErrorCode, string> = { slot_taken: "That time has just been taken. Choose another.", duplicate: "This patient already has an appointment on that day.", too_many: "This patient already has several upcoming appointments.", unavailable: "That is no longer possible. Reload the page to see the current state.", too_late: "It is too late to change this appointment." };
/** Wraps every staff action: checks the session and capability on the server, and turns failures into messages that reveal nothing internal. */
export async function staff(cap: Capability | null, fn: (u: SessionUser) => Promise<Out | void>, opts: { site?: boolean } = {}): Promise<Out> {
  const u = await currentUser();
  if (!u || u.role === "patient") return { ok: false, error: "Your session has ended. Sign in again." };
  if (cap && !can(u, cap)) return { ok: false, error: "Your role does not allow this." };
  try {
    const r = (await fn(u)) ?? { ok: true };
    if (r.ok) { if (opts.site) updateTag("site"); refresh(); }
    return r;
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.message || undefined, fields: e.fields };
    if (e instanceof BookingError) return { ok: false, error: BOOKING[e.code] };
    if (e instanceof PaymentError || e instanceof UploadError) return { ok: false, error: e.message };
    const c = pgCode(e);
    if (c === "23503") return { ok: false, error: "Other records use this, so it cannot be deleted. Make it inactive instead." };
    if (c === "23505") return { ok: false, error: "Another record already uses that value." };
    if (c === "42501") return { ok: false, error: "This record is locked. Approved records are corrected with a new version or an amendment." };
    console.error("staff action failed", c, e instanceof Error ? e.message : "unknown");
    return { ok: false, error: "Something went wrong and nothing was saved. Try again." };
  }
}
