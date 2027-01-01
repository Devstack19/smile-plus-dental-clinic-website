/** First-time setup of an empty production database: clinic facts and editorial content only, no people except the dentist. */
import "./env";
import { randomUUID } from "node:crypto";
const { sql } = await import("../src/lib/db");
const { seedBase } = await import("../src/lib/base-seed");
const [m] = await sql`select value from app_meta where key = 'mode'`;
if (m?.value !== "production") throw new Error("Run migrations with APP_MODE=production first");
if ((await sql`select 1 from doctors limit 1`).length) console.log("already set up, nothing changed");
else { await sql.begin((tx) => seedBase(tx, randomUUID())); console.log("production content created"); }
await sql.end();
