import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/auth";
import { listRows, parseQuery } from "@/lib/list";
import { can } from "@/lib/permissions";
import { getResource } from "@/lib/resources";
import { fmtDateTime, istDate, weekdayName } from "@/lib/time";
export const dynamic = "force-dynamic";
/** Values that begin with =, +, - or @ can run as formulas in a spreadsheet, so text cells are neutralised. */
const esc = (v: string, text = true) => { const s = text && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export async function GET(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params, r = getResource(resource), u = await currentUser();
  if (!r) return new Response("Not found", { status: 404 });
  if (!u || !can(u, r.cap)) return new Response("Not allowed", { status: 403 });
  const { rows, total } = await listRows(r, parseQuery(r, Object.fromEntries(new URL(req.url).searchParams)), 20000, 0);
  await audit(u, "exported", r.title, null, { rows: rows.length, of: total });
  const line = (row: Record<string, unknown>) => r.columns.map((c) => { const v = row[c.key]; if (v == null) return ""; if (c.type === "money") return String(Number(v) / 100); if (c.type === "number") return String(v); if (v instanceof Date) return esc(fmtDateTime(v)); if (c.type === "weekday") return weekdayName(Number(v)); if (typeof v === "boolean") return v ? "Yes" : "No"; return esc(c.labels?.[String(v)] ?? String(v)); }).join(",");
  const csv = "\uFEFF" + [r.columns.map((c) => esc(c.type === "money" ? `${c.label} (INR)` : c.label)).join(","), ...rows.map(line)].join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${resource}-${istDate()}.csv"`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
