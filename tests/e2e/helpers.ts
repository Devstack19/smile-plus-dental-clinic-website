import { expect, type Browser, type Page } from "@playwright/test";
import postgres from "postgres";
export const db = () => postgres(process.env.DATABASE_URL!, { max: 2 });
let n = 0;
/** Each actor gets an address of its own, so per-address limits apply as they would to separate people. */
export const person = async (b: Browser, o: object = {}) => (await b.newContext({ extraHTTPHeaders: { "x-real-ip": `10.${process.pid % 250}.${Math.floor(Math.random() * 250)}.${++n}` }, locale: "en-IN", reducedMotion: "reduce", ...o })).newPage();
export async function enter(p: Page, role: "administrator" | "dentist" | "reception" | "patient") { await p.goto("/demo"); await p.getByRole("button", { name: `Enter as ${role}` }).click(); await p.waitForURL(role === "patient" ? /\/portal$/ : /\/admin$/); }
export async function pickDay(p: Page, nth = 0) { const days = p.locator("button[data-date]:enabled"); await expect(days.first()).toBeVisible({ timeout: 15_000 }); if ((await days.count()) <= nth) { await p.getByRole("button", { name: "Next month" }).click(); await expect(days.first()).toBeVisible(); } const d = days.nth(nth), date = (await d.getAttribute("data-date"))!; await d.click(); return date; }
let c = Math.floor(Math.random() * 9e5);
export const phone = () => `98${String(process.pid % 1000).padStart(3, "0")}${String(++c % 1e5).padStart(5, "0")}`;
export async function toTime(p: Page, day = 2) { await p.goto("/en/book"); await p.getByRole("button", { name: /^Consultation/ }).click(); await p.getByRole("button", { name: /Ronak D\. Dewani/ }).click(); await expect(p.getByRole("heading", { name: "Which day suits you?" })).toBeVisible(); const date = await pickDay(p, day); await expect(p.getByRole("heading", { name: "What time?" })).toBeVisible(); return date; }
export async function details(p: Page, name: string, ph: string, whatsapp = true) {
  await p.getByLabel("Full name").fill(name); await p.getByLabel(/Mobile/).first().fill(ph); await p.getByRole("button", { name: "Continue" }).click();
  await expect(p.getByRole("heading", { name: "Check the details" })).toBeVisible(); await p.getByLabel(/I agree that the clinic/).check(); if (whatsapp) await p.getByLabel(/on WhatsApp/).check();
}
export async function book(p: Page, name: string, ph: string, day = 2) {
  const date = await toTime(p, day), t = p.locator("button[data-time]").first(), time = (await t.getAttribute("data-time"))!; await t.click(); await details(p, name, ph);
  await p.getByRole("button", { name: "Request appointment" }).click(); await expect(p.getByTestId("reference")).toBeVisible({ timeout: 15_000 }); return { ref: (await p.getByTestId("reference").innerText()).trim(), date, time };
}
export async function pdf(p: Page, href: string) { const r = await p.request.get(href); expect(r.status(), href).toBe(200); expect(r.headers()["content-type"]).toContain("pdf"); const b = await r.body(); expect(b.subarray(0, 5).toString()).toBe("%PDF-"); return b; }
