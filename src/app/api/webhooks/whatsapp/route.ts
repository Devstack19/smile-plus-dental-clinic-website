import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isDemo } from "@/lib/env";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, t = process.env.WHATSAPP_VERIFY_TOKEN;
  return t && q.get("hub.mode") === "subscribe" && safeEqual(q.get("hub.verify_token") ?? "", t) ? new Response(q.get("hub.challenge") ?? "") : new Response("Forbidden", { status: 403 });
}
type Payload = { entry?: { changes?: { value?: { statuses?: { id: string; status: string; errors?: { title?: string }[] }[] } }[] }[] };
/** The only place a message can become "delivered" or "read". Meta's signature over the raw body is checked first. */
export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET, raw = await req.text();
  if (isDemo() || !secret || !safeEqual(req.headers.get("x-hub-signature-256") ?? "", `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`)) return new Response("Forbidden", { status: 403 });
  let body: Payload; try { body = JSON.parse(raw); } catch { return new Response("Bad request", { status: 400 }); }
  const rank: Record<string, string[]> = { delivered: ["sent"], read: ["sent", "delivered"], failed: ["sent"] };
  for (const s of body.entry?.flatMap((e) => e.changes?.flatMap((c) => c.value?.statuses ?? []) ?? []) ?? [])
    if (rank[s.status]) await sql`update notifications set status = ${s.status}, error = ${s.errors?.[0]?.title ?? null}, updated_at = now() where provider_id = ${s.id} and status in ${sql(rank[s.status])}`;
  return new Response("ok");
}
