import "server-only";
import { sql } from "./db";
/** Fixed window, stored in Postgres so it holds across serverless instances. Returns false when over the limit. */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const start = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const [r] = await sql`insert into rate_limits (key, window_start) values (${key.slice(0, 200)}, ${start})
    on conflict (key, window_start) do update set count = rate_limits.count + 1 returning count`;
  if (Math.random() < 0.02) await sql`delete from rate_limits where window_start < now() - interval '1 day'`;
  return r.count <= limit;
}
