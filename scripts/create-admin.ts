/** Creates a staff account. The password is read from STAFF_PASSWORD or generated and printed once. */
import "./env";
import { parseArgs } from "node:util";
const { values: v } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "admin" } } });
if (!v.email || !v.name || !["admin", "dentist", "receptionist"].includes(v.role!)) { console.error('Usage: npm run db:create-admin -- --email you@example.com --name "Full Name" [--role admin|dentist|receptionist]'); process.exit(1); }
const { sql } = await import("../src/lib/db");
const { hashPassword, randomCode } = await import("../src/lib/crypto");
const pw = process.env.STAFF_PASSWORD ?? randomCode(16);
await sql`insert into users (role, name, email, password_hash) values (${v.role!}, ${v.name}, ${v.email.toLowerCase()}, ${await hashPassword(pw)})`;
console.log(`Created ${v.role} ${v.email}`);
if (!process.env.STAFF_PASSWORD) console.log(`Password (shown once, change it after signing in): ${pw}`);
await sql.end();
