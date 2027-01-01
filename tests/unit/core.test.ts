import assert from "node:assert/strict";
import { test } from "node:test";
process.env.APP_SECRET ??= Buffer.alloc(32, 7).toString("base64");
import { base32, decrypt, encrypt, hashPassword, signedDocUrl, totp, verifyDocSignature, verifyPassword, verifyTotp } from "../../src/lib/crypto";
import { inr, toPaise, totals } from "../../src/lib/money";
import { openStatus } from "../../src/lib/open-status";
import { can } from "../../src/lib/permissions";
import { maskPhone, normalisePhone, showPhone } from "../../src/lib/phone";
import { slotsForDate, type Schedule } from "../../src/lib/slots";
import { adult, child, surfacesFor } from "../../src/lib/teeth";
import { addDays, fmtTime, fromIst, isDate, istDate } from "../../src/lib/time";
import en from "../../src/i18n/en";
import gu from "../../src/i18n/gu";
import hi from "../../src/i18n/hi";

test("India time does not depend on the server's zone", () => {
  assert.equal(istDate(new Date("2027-01-01T18:29:00Z")), "2027-01-01");
  assert.equal(istDate(new Date("2027-01-01T18:30:00Z")), "2027-01-02");
  assert.equal(fromIst("2027-01-02", "09:00").toISOString(), "2027-01-02T03:30:00.000Z");
  assert.match(fmtTime(new Date("2027-01-02T03:30:00Z")), /9:00\sam/i);
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.ok(!isDate("2027-02-30") && isDate("2027-02-28"));
});
test("phone numbers", () => {
  for (const v of ["97249 76002", "+91 97249-76002", "097249 76002", "919724976002"]) assert.equal(normalisePhone(v), "+919724976002");
  for (const v of ["12345", "1234567890", "", "97249760021"]) assert.equal(normalisePhone(v), null);
  assert.equal(showPhone("+919724976002"), "+91 97249 76002"); assert.ok(maskPhone("+919724976002").endsWith("6002") && !maskPhone("+919724976002").includes("9724"));
});
test("money is exact, discounts come before tax", () => {
  assert.equal(toPaise("1234.56"), 123456); assert.equal(inr(12345600), "₹1,23,456"); assert.equal(inr(150), "₹1.50");
  const t = totals([{ quantity: 2, unit_price: 50000, tax_percent: 18 }, { quantity: 1, unit_price: 100000, tax_percent: 0 }], 20000);
  assert.equal(t.subtotal, 200000); assert.equal(t.discount, 20000); assert.equal(t.tax, 16200); assert.equal(t.total, 196200);
});
test("passwords, encryption and signed links", async () => {
  const h = await hashPassword("a long password"); assert.ok(await verifyPassword("a long password", h)); assert.ok(!(await verifyPassword("other", h))); assert.ok(!(await verifyPassword("x", null)));
  const c = encrypt(Buffer.from("x-ray"), "file"); assert.equal(decrypt(c, "file").toString(), "x-ray"); assert.ok(!c.includes("x-ray"));
  assert.throws(() => decrypt(c, "mfa"), "a key for one purpose must not open another"); const bad = Buffer.from(c); bad[bad.length - 1] ^= 1; assert.throws(() => decrypt(bad, "file"));
  const id = "d0000000-0000-4000-8000-000000000001", q = (u: string) => new URL(u, "http://x").searchParams, p = q(signedDocUrl("file", id));
  assert.ok(verifyDocSignature("file", id, p.get("e"), p.get("s"))); assert.ok(!verifyDocSignature("invoice", id, p.get("e"), p.get("s"))); assert.ok(!verifyDocSignature("file", id, String(Number(p.get("e")) + 60), p.get("s")));
  const old = q(signedDocUrl("file", id, -1)); assert.ok(!verifyDocSignature("file", id, old.get("e"), old.get("s")), "expired links are refused");
});
test("authenticator codes match RFC 6238", () => {
  const s = Buffer.from("12345678901234567890"); assert.equal(totp(s, 59_000), "287082"); assert.equal(totp(s, 1111111109_000), "081804");
  assert.ok(verifyTotp(s, totp(s, 1e12), 1e12 + 25_000)); assert.ok(!verifyTotp(s, totp(s, 1e12), 1e12 + 120_000)); assert.equal(base32(s), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
});
const day = "2027-01-04", now = fromIst("2027-01-01", "09:00");
const base = (o: Partial<Schedule> = {}): Schedule => ({ clinic: [{ weekday: 1, from: "09:00", to: "12:00" }], doctor: [], blocks: [], busy: [], duration: 30, step: 30, minNoticeMinutes: 120, maxAdvanceDays: 60, dailyLimit: null, ...o }) as Schedule;
test("free times follow hours, blocks, bookings and limits", () => {
  const all = slotsForDate(day, base(), now); assert.deepEqual(all, ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  assert.deepEqual(slotsForDate("2027-01-05", base(), now), [], "closed weekday");
  assert.deepEqual(slotsForDate(day, base({ duration: 60 }), now).at(-1), "11:00", "a visit must end before closing");
  assert.deepEqual(slotsForDate(day, base({ blocks: [{ starts_on: day, ends_on: day, start_time: null, end_time: null }] }), now), []);
  assert.deepEqual(slotsForDate(day, base({ blocks: [{ starts_on: day, ends_on: day, start_time: "10:00", end_time: "11:00" }] }), now), ["09:00", "09:30", "11:00", "11:30"]);
  assert.deepEqual(slotsForDate(day, base({ busy: [{ starts_at: fromIst(day, "09:30"), ends_at: fromIst(day, "10:30") }] }), now), ["09:00", "10:30", "11:00", "11:30"]);
  assert.deepEqual(slotsForDate(day, base(), fromIst(day, "08:45")), ["11:00", "11:30"], "minimum notice"); assert.deepEqual(slotsForDate(day, base({ dailyLimit: 1, busy: [{ starts_at: fromIst(day, "09:00"), ends_at: fromIst(day, "09:30") }] }), now), [], "daily limit"); assert.deepEqual(slotsForDate("2027-06-07", base(), now), [], "too far ahead");
});
test("open now", () => {
  const h = [{ weekday: 1, opens: "09:00", closes: "19:30" }] as never; assert.equal(openStatus(h, fromIst(day, "10:00"))?.open, true); const c = openStatus(h, fromIst(day, "20:00")); assert.equal(c?.open, false);
});
test("roles", () => {
  const r = (role: string, doctor_id: string | null = null) => ({ role, doctor_id }) as Parameters<typeof can>[0];
  assert.ok(!can(r("receptionist"), "clinical.read")); assert.ok(!can(r("receptionist"), "billing.discount")); assert.ok(!can(r("admin"), "clinical.write")); assert.ok(!can(r("dentist"), "clinical.write"), "needs a linked profile"); assert.ok(can(r("dentist", "x"), "clinical.write")); assert.ok(!can(r("patient"), "appointments"));
});
test("FDI chart is complete", () => { assert.equal(new Set([...adult.upper, ...adult.lower]).size, 32); assert.equal(new Set([...child.upper, ...child.lower]).size, 20); assert.equal(surfacesFor(36).length, 5); });
test("every message exists in all three languages with the same placeholders", () => {
  const walk = (a: unknown, b: unknown, path: string) => {
    if (typeof a === "string") { assert.equal(typeof b, "string", path); assert.ok((b as string).trim(), path); assert.deepEqual([...(a.match(/\{\w+\}/g) ?? [])].sort(), [...((b as string).match(/\{\w+\}/g) ?? [])].sort(), path); return; }
    assert.deepEqual(Object.keys(a as object), Object.keys(b as object), path); for (const k of Object.keys(a as object)) walk((a as never)[k], (b as never)[k], `${path}.${k}`);
  };
  walk(en, gu, "gu"); walk(en, hi, "hi");
});
