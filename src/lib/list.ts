import "server-only";
import { sql } from "./db";
import type { Resource } from "./resources";
import { addDays, fromIst, isDate } from "./time";

export type Query = { q: string; sort: string; desc: boolean; page: number; filters: Record<string, string>; from: string; to: string };
export const PAGE = 20;
export function parseQuery(r: Resource, p: Record<string, string | string[] | undefined>): Query {
  const s = (k: string) => (typeof p[k] === "string" ? (p[k] as string).slice(0, 100) : "");
  const sort = r.columns.some((c) => c.key === s("sort")) ? s("sort") : r.sort;
  const filters = Object.fromEntries((r.filters ?? []).map((f) => [f.key, s(f.key)]).filter(([k, v]) => v && Object.hasOwn(r.filters!.find((f) => f.key === k)!.options, v)));
  return { q: s("q").trim(), sort, desc: s("dir") ? s("dir") === "desc" : sort === r.sort && !!r.desc, page: Math.max(1, Math.min(9999, Number(s("page")) || 1)), filters, from: isDate(s("from")) ? s("from") : "", to: isDate(s("to")) ? s("to") : "" };
}
function parts(r: Resource, q: Query) {
  const like = `%${q.q.replace(/[\\%_]/g, "\\$&")}%`;
  const digits = q.q.replace(/[\s+-]/g, ""), phoneish = /^\d{5,}$/.test(digits) && r.search.includes("phone");
  const isDay = !!r.dateRange && ["issue_date", "rx_date", "purchase_date", "logged_on"].includes(r.dateRange);
  const col = r.dateRange ? sql(r.dateRange) : null;
  return sql`from (${sql.unsafe(r.source ?? `select * from ${r.table}`)}) r where true
    ${q.q && r.search.length ? sql`and (false ${r.search.map((c) => sql`or r.${sql(c)}::text ilike ${like}`)} ${phoneish ? sql`or r.phone like ${`%${digits.slice(-10)}%`}` : sql``})` : sql``}
    ${/* an empty array would be sent as a parameter */ Object.keys(q.filters).length ? Object.entries(q.filters).map(([k, v]) => sql`and r.${sql(k)}::text = ${v}`) : sql``}
    ${col && q.from ? sql`and r.${col} >= ${isDay ? q.from : fromIst(q.from, "00:00")}` : sql``}
    ${col && q.to ? sql`and r.${col} < ${isDay ? addDays(q.to, 1) : fromIst(addDays(q.to, 1), "00:00")}` : sql``}`;
}
export async function listRows(r: Resource, q: Query, limit = PAGE, offset = (q.page - 1) * PAGE) {
  const dir = q.desc ? sql`desc nulls last` : sql`asc nulls last`;
  const [rows, [{ n }]] = await Promise.all([
    sql`select r.* ${parts(r, q)} order by r.${sql(q.sort)} ${dir}, r.id limit ${limit} offset ${offset}`,
    sql`select count(*)::int as n ${parts(r, q)}`,
  ]);
  return { rows: [...rows] as Record<string, unknown>[], total: n as number };
}
export const refOptions = async (q: string) => [...(await sql.unsafe(q))].map((r) => ({ id: String(r.id), label: String(r.label) }));
