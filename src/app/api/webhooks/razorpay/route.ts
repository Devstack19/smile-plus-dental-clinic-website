import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { dispatch } from "@/lib/notify";
import { captureOrder, razorpay } from "@/lib/payments";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET, raw = await req.text();
  if (!razorpay() || !secret || !safeEqual(req.headers.get("x-razorpay-signature") ?? "", createHmac("sha256", secret).update(raw).digest("hex"))) return new Response("Forbidden", { status: 403 });
  let e: { event?: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } }; try { e = JSON.parse(raw); } catch { return new Response("Bad request", { status: 400 }); }
  const p = e.payload?.payment?.entity;
  if (p && e.event === "payment.captured") { const r = await captureOrder(p.order_id, p.id); await dispatch(r.messages); }
  if (p && e.event === "payment.failed") await sql`update payments set status = 'failed' where provider_order_id = ${p.order_id} and status = 'created'`;
  return new Response("ok");
}
