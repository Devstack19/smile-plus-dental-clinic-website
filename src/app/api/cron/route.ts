import { queueReminders } from "@/lib/booking";
import { safeEqual } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { dispatch } from "@/lib/notify";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** Reminders, follow-up prompts, retries and housekeeping. Called by a scheduler with the shared secret. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return Response.json({ error: "unauthorised" }, { status: 401 });
  const queued = await queueReminders();
  const handled = await dispatch();
  await sql`delete from sessions where expires_at < now()`;
  await sql`delete from rate_limits where window_start < now() - interval '1 day'`;
  await sql`delete from portal_invites where expires_at < now() - interval '30 days'`;
  return Response.json({ queued: queued.length, handled });
}
