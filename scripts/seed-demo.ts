import "./env";
const { seedDemo } = await import("../src/lib/demo-seed");
const { sql } = await import("../src/lib/db");
await seedDemo();
const [c] = await sql`select (select count(*) from appointments)::int as appointments, (select count(*) from patients)::int as patients, (select count(*) from invoices)::int as invoices`;
console.log("demonstration data ready", c);
await sql.end();
