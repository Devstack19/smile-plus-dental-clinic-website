/** Applies db/migrations/*.sql in order, each in its own transaction. Safe to run repeatedly and concurrently. */
import "./env";
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

const deploy = process.argv.includes("--deploy");
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const { sql } = await import("../src/lib/db");
const mode = process.env.APP_MODE === "production" ? "production" : "demo";
await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
await sql`alter table schema_migrations enable row level security`;
for (const f of readdirSync("db/migrations").filter((x) => x.endsWith(".sql")).sort()) {
  await sql.begin(async (tx: postgres.TransactionSql) => {
    await tx`select pg_advisory_xact_lock(727001)`;
    if ((await tx`select 1 from schema_migrations where name = ${f}`).length) return;
    await tx.unsafe(readFileSync(`db/migrations/${f}`, "utf8"));
    await tx`insert into schema_migrations (name) values (${f})`;
    console.log("applied", f);
  });
}
// The stamp is permanent: a database that has ever been production can never become a demo database.
await sql`insert into app_meta (key, value) values ('mode', ${mode}) on conflict (key) do nothing`;
const [m] = await sql`select value from app_meta where key = 'mode'`;
if (m.value !== mode) {
  console.error(`Refusing to continue: APP_MODE is "${mode}" but this database is stamped "${m.value}".`);
  process.exit(1);
}
if (deploy && mode === "demo" && !(await sql`select 1 from doctors limit 1`).length) {
  const { seedDemo } = await import("../src/lib/demo-seed");
  await seedDemo();
  console.log("seeded demonstration data");
}
console.log(`database ready (${mode})`);
await sql.end();
