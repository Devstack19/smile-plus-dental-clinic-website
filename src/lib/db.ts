import postgres from "postgres";

type G = typeof globalThis & { __sql?: postgres.Sql };
const g = globalThis as G;
/** Supabase's shared transaction pooler. It rejects named statements, and stalls when several queries share one connection at once. */
const pooled = /pooler\.supabase\.com/.test(process.env.DATABASE_URL ?? "");

/** Parameterised SQL client. Every `${value}` is bound, never interpolated. */
export const sql: postgres.Sql =
  g.__sql ??
  postgres(process.env.DATABASE_URL ?? "postgres://unset:unset@127.0.0.1:1/unset", {
    max: process.env.VERCEL ? 5 : 10,
    ...(pooled ? { max_pipeline: 1 } : {}),
    idle_timeout: 20,
    prepare: !pooled,
    ssl: /supabase\.(com|co)/.test(process.env.DATABASE_URL ?? "") ? "require" : undefined,
    onnotice: () => {},
    types: {
      // Keep SQL dates as 'YYYY-MM-DD' strings: a JS Date would silently shift across timezones.
      date: { to: 1082, from: [1082], serialize: (v: string) => v, parse: (v: string) => v },
      numeric: { to: 1700, from: [1700], serialize: (v: number) => String(v), parse: (v: string) => Number(v) },
      int8: { to: 20, from: [20], serialize: (v: number) => String(v), parse: (v: string) => Number(v) },
    },
  });
g.__sql = sql;

export type Tx = postgres.TransactionSql | postgres.Sql;

export async function nextNumber(tx: Tx, name: string): Promise<number> {
  const [r] = await tx`insert into counters (name, value) values (${name}, 1)
    on conflict (name) do update set value = counters.value + 1 returning value`;
  return r.value;
}

export const pgCode = (e: unknown) => (typeof e === "object" && e && "code" in e ? String((e as { code: unknown }).code) : "");
