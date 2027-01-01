import postgres from "postgres";
const url = process.env.DATABASE_URL!, u = new URL(url);
if (!["localhost", "127.0.0.1"].includes(u.hostname) || !/test/.test(u.pathname)) throw new Error("The live-mode test database must be local and have \"test\" in its name: it is wiped");
const sql = postgres(url, { onnotice: () => {} });
await sql.unsafe("drop schema public cascade; create schema public");
await sql.end();
