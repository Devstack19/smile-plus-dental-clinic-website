/** Runs against the disposable test database only. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { availability, BookingError, cancelBooking, createBooking, rescheduleBooking } from "../../src/lib/booking";
import { sql } from "../../src/lib/db";
import { DEMO, seedDemo } from "../../src/lib/demo-seed";
import { addDays, istDate } from "../../src/lib/time";

let treatment = "", slots: [string, string][] = [];
before(async () => {
  assert.match(process.env.DATABASE_URL ?? "", /smile_test/, "refusing to run outside the test database");
  await seedDemo(); treatment = (await sql`select id from treatments where slug = 'consultation'`)[0].id;
  slots = Object.entries(await availability(DEMO.doctor1, treatment, addDays(istDate(), 2), addDays(istDate(), 25))).flatMap(([d, t]) => t.map((x): [string, string] => [d, x]));
});
after(() => sql.end());
let n = 0;
const book = (date: string, time: string, o: object = {}) => createBooking({ doctorId: DEMO.doctor1, treatmentId: treatment, date, time, name: "Test Person", phone: `+9180000${String(++n).padStart(5, "0")}`, email: "", note: "", locale: "en", whatsapp: true, sms: false, emailConsent: false, idempotencyKey: randomUUID(), source: "website", actor: "Test", isDemo: true, ...o } as never);
const refused = (e: unknown) => /slot_taken|unavailable/.test(code(e));
const code = (e: unknown) => (e instanceof BookingError ? e.code : String(e));

test("twenty people after the same time: exactly one gets it", async () => {
  const [d, t] = slots[3], r = await Promise.allSettled(Array.from({ length: 20 }, () => book(d, t)));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  for (const x of r) if (x.status === "rejected") assert.match(code(x.reason), /slot_taken|unavailable/);
  assert.equal((await sql`select count(*)::int as n from appointments where doctor_id = ${DEMO.doctor1} and starts_at = ${new Date(`${d}T${t}:00+05:30`)} and status <> 'cancelled'`)[0].n, 1);
});
test("the same request sent ten times books once", async () => {
  const [d, t] = slots[6], key = randomUUID(), r = await Promise.all(Array.from({ length: 10 }, () => book(d, t, { phone: "+918111111111", idempotencyKey: key }))); assert.equal(new Set(r.map((x) => x.reference)).size, 1);
});
test("one person cannot hold two visits on one day, or too many in all", async () => {
  const phone = "+918222222222", days = [...new Set(slots.slice(20).map(([d]) => d))], at = (d: string, i: number) => slots.filter((s) => s[0] === d).at(-1 - i)!;
  await book(...at(days[0], 0), { phone }); await assert.rejects(book(...at(days[0], 2), { phone }), (e) => code(e) === "duplicate");
  let stop = ""; for (const d of days.slice(1, 8)) try { await book(...at(d, 0), { phone }); } catch (e) { stop = code(e); break; } assert.equal(stop, "too_many");
});
test("closed, past and overlapping times are refused by the server", async () => {
  const [d] = slots[0]; await assert.rejects(book(d, "03:00"), refused); await assert.rejects(book(addDays(istDate(), -3), "10:00"), refused); await assert.rejects(book(addDays(istDate(), 12), "10:00"), refused, "holiday");
});
test("the database itself refuses an overlap", async () => {
  const [a] = await sql`select * from appointments where status = 'confirmed' and starts_at > now() limit 1`;
  await assert.rejects(sql`insert into appointments (reference, patient_id, doctor_id, treatment_id, starts_at, ends_at, status, source) values ('SP-TEST-0001', ${a.patient_id}, ${a.doctor_id}, ${a.treatment_id}, ${new Date(a.starts_at.getTime() + 6e4)}, ${a.ends_at}, 'confirmed', 'phone')`, /exclusion|overlap/);
});
test("cancelling frees the time, moving swaps it, and both leave a trail", async () => {
  const [d, t] = slots[9], [d2, t2] = slots[14], a = await book(d, t); await assert.rejects(book(d, t), (e) => /slot_taken|unavailable/.test(code(e)));
  await rescheduleBooking({ id: a.id, actor: "Test", staff: false, date: d2, time: t2 }); const b = await book(d, t); await cancelBooking({ id: b.id, actor: "Test", staff: false, reason: "test" }); await book(d, t);
  const ev = await sql`select event from appointment_events where appointment_id = ${a.id} order by created_at`; assert.deepEqual(ev.map((e) => e.event), ["requested", "moved"]);
  await assert.rejects(rescheduleBooking({ id: b.id, actor: "Test", staff: false, date: d2, time: t2 }), (e) => code(e) === "unavailable");
});
test("demonstration messages are simulated, never sent, and respect consent", async () => {
  const { dispatch } = await import("../../src/lib/notify"), a = await book(...slots.at(-2)!), b = await book(...slots.at(-5)!, { whatsapp: false }); await dispatch();
  const m = await sql`select appointment_id, status, body from notifications where appointment_id in ${sql([a.id, b.id])}`; assert.equal(m.find((x) => x.appointment_id === a.id)?.status, "simulated"); assert.ok(m.filter((x) => x.appointment_id === b.id).every((x) => x.status === "skipped"));
  assert.ok((await sql`select count(*)::int as n from notifications where status in ('sent','delivered')`)[0].n === 0); assert.ok(!m.some((x) => /root canal|consultation|implant/i.test(x.body)), "no clinical details in messages");
});
