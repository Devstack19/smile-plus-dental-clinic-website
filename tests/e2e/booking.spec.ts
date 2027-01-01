import { expect, test } from "@playwright/test";
import { book, db, details, enter, pdf, person, phone, pickDay, toTime } from "./helpers";

test("a patient books, reception sees it at once, confirms it, and the patient moves and cancels it", async ({ browser }) => {
  const p = await person(browser), ph = phone(), name = "Kiran Testbooking", b = await book(p, name, ph);
  expect(b.ref).toMatch(/^SP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  await expect(p.getByRole("heading", { name: "Request received" })).toBeVisible(); await expect(p.getByText("Appointment confirmed")).toHaveCount(0);
  await expect(p.locator("figure")).toContainText(b.ref); await expect(p.locator("figure")).toContainText(/simulat/i);
  await pdf(p, (await p.getByRole("link", { name: "Download details (PDF)" }).getAttribute("href"))!);
  const desk = await person(browser); await enter(desk, "reception"); await desk.goto(`/admin/appointments?date=${b.date}`);
  await desk.getByRole("link", { name: new RegExp(name) }).click(); await expect(desk.getByText("Waiting for confirmation").first()).toBeVisible(); await expect(desk.getByText("Simulated").first()).toBeVisible();
  await desk.getByRole("button", { name: "Confirm appointment" }).click(); await expect(desk.getByText("Confirmed", { exact: true }).first()).toBeVisible();
  await p.getByRole("link", { name: "Change or cancel" }).click(); await p.getByLabel(/Mobile/).fill(ph); await p.getByRole("button", { name: "Find appointment" }).click();
  await expect(p.locator("[data-status=confirmed]")).toBeVisible();
  await p.getByRole("button", { name: "Change time" }).or(p.locator("article button[aria-expanded]")).first().click(); await pickDay(p, 5); await p.locator("button[data-time]").last().click(); await p.locator("article section button.btn-metal").click();
  await expect(p.locator("[data-status=pending]")).toBeVisible(); // online changes wait for the clinic again
  await p.locator("article button:not([aria-expanded])").filter({ hasText: /^Cancel/ }).first().click(); await p.locator("dialog[open] .btn-danger").click(); await expect(p.locator("[data-status=cancelled]")).toBeVisible();
  await desk.reload(); await expect(desk.getByText("Cancelled", { exact: true }).first()).toBeVisible();
  const sql = db(), rows = await sql`select n.template, n.status from notifications n join appointments a on a.id = n.appointment_id where a.reference = ${b.ref}`; expect(rows.map((r) => r.template).sort()).toEqual(["booking_cancelled", "booking_confirmed", "booking_received", "booking_received"]); expect(rows.every((r) => r.status === "simulated")).toBe(true); await sql.end();
});
test("two people race for one time: one succeeds, the other is asked to choose again", async ({ browser }) => {
  const [a, b] = await Promise.all([person(browser), person(browser)]); await Promise.all([toTime(a, 7), toTime(b, 7)]);
  const time = await a.locator("button[data-time]").nth(1).getAttribute("data-time"); await Promise.all([a, b].map((p) => p.locator(`button[data-time="${time}"]`).click()));
  await Promise.all([details(a, "Race One", phone()), details(b, "Race Two", phone())]); await Promise.all([a, b].map((p) => p.getByRole("button", { name: "Request appointment" }).click()));
  const won = (p: typeof a) => p.getByTestId("reference").waitFor({ timeout: 15_000 }).then(() => 1), lost = (p: typeof a) => p.getByText(/just booked that time/).waitFor({ timeout: 15_000 }).then(() => 0);
  const r = await Promise.all([a, b].map((p) => Promise.any([won(p), lost(p)]))); expect(r.sort()).toEqual([0, 1]);
  const loser = (await a.getByTestId("reference").count()) ? b : a; await expect(loser.locator("button[data-time]").first()).toBeVisible(); await expect(loser.locator(`button[data-time="${time}"]`)).toHaveCount(0);
});
test("the form explains mistakes, needs consent, and wrong look-ups reveal nothing", async ({ browser }) => {
  const p = await person(browser); await toTime(p, 9); await p.locator("button[data-time]").first().click(); await p.getByRole("button", { name: "Continue" }).click();
  await expect(p.getByText("Enter your full name.")).toBeVisible(); await expect(p.getByText("Enter a 10-digit Indian mobile number.")).toBeVisible();
  await p.getByLabel("Full name").fill("Test Consent"); await p.getByLabel(/Mobile/).first().fill("12345"); await p.getByRole("button", { name: "Continue" }).click(); await expect(p.getByText("Enter a 10-digit Indian mobile number.")).toBeVisible();
  await p.getByLabel(/Mobile/).first().fill(phone()); await p.getByRole("button", { name: "Continue" }).click(); await p.getByRole("button", { name: "Request appointment" }).click(); await expect(p.getByText("We need your agreement")).toBeVisible();
  await p.goto("/en/appointment-status"); await p.getByLabel("Reference").first().fill("SP-AAAA-AAAA"); await p.getByLabel(/Mobile/).fill("9800000000"); await p.getByRole("button", { name: "Find appointment" }).click(); await expect(p.getByText(/No appointment matches/)).toBeVisible();
});
test("booking works on a phone in Gujarati and in Hindi", async ({ browser }) => {
  for (const l of ["gu", "hi"]) { const p = await person(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await p.goto(`/${l}/book?treatment=root-canal-treatment`);
    if (!(await p.getByRole("button", { name: /Dewani|દેવાણી|देवाणी/ }).count())) await p.locator("main ul button").first().click();
    await p.locator("main ul button").first().click(); await pickDay(p, l === "gu" ? 4 : 8); await p.locator("button[data-time]").first().click(); await p.locator("#bk-name").fill(l === "gu" ? "કિરણ પટેલ" : "किरण पटेल"); await p.locator("#bk-phone").fill(phone()); await p.locator("form .btn-metal").click(); await p.locator("main input[type=checkbox]").first().check(); await p.locator("main input[type=checkbox]").nth(1).check(); await p.locator("main button.btn-metal").last().click();
    await expect(p.getByTestId("reference")).toBeVisible(); await expect(p.locator("figure p").nth(1)).toHaveText(l === "gu" ? /[\u0A80-\u0AFF]/ : /[\u0900-\u097F]/); await pdf(p, (await p.locator("a[href*='/api/doc/appointment']").getAttribute("href"))!); }
});
