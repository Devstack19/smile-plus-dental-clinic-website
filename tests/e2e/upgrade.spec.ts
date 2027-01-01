import { expect, test } from "@playwright/test";
import { extraByLocale } from "../../src/i18n/extra";

test.describe("3D teaching models", () => {
  for (const l of ["en", "gu", "hi"] as const) test(`every model and step can be opened in ${l}`, async ({ page }) => {
    const x = extraByLocale[l].lab, errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/${l}/tooth-in-3d`); await expect(page.getByRole("button", { name: x.front })).toBeVisible({ timeout: 30_000 });
    for (const scene of ["anatomy", "canal", "crown", "implant"] as const) {
      await page.getByRole("tab", { name: x.scenes[scene].name, exact: true }).click();
      for (const s of x.scenes[scene].steps) { await page.getByRole("button", { name: new RegExp(`^\\d\\. ${s.t}`) }).click(); await expect(page.getByText(s.d)).toBeVisible(); }
    }
    expect(errors).toEqual([]);
  });
  test("naming a part explains it, and the model turns with the keyboard", async ({ page }) => {
    const x = extraByLocale.en.lab; await page.goto("/en/tooth-in-3d"); await expect(page.getByRole("button", { name: x.front })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: x.spots.gum.t, exact: true }).last().click(); await expect(page.getByText(x.spots.gum.d)).toBeVisible();
    await page.getByRole("group", { name: /Tooth anatomy/ }).press("ArrowRight"); await expect(page.getByRole("button", { name: x.front })).toBeVisible();
  });
  test("pictures of the steps stand in when WebGL is missing", async ({ page }) => {
    await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : (o as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof o; });
    await page.goto("/en/tooth-in-3d"); await expect(page.getByText(extraByLocale.en.lab.flat)).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Cut open/ }).click(); await expect(page.getByRole("img", { name: /Cut open/ })).toBeVisible();
  });
});

test("with motion on, everything on the home page is visible after scrolling past it", async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: "no-preference", viewport: { width: 1280, height: 800 } }), page = await c.newPage(), errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:3100/en"); await expect(page.locator("html.lenis")).toHaveCount(1, { timeout: 15_000 });
  for (let y = 0, h = 9000; y < h; y += 500) { h = await page.evaluate((t) => { scrollTo({ top: t, behavior: "instant" }); return document.body.scrollHeight; }, y); await page.waitForTimeout(150); }
  await page.waitForTimeout(1800);
  const hidden = await page.evaluate(() => [...document.querySelectorAll("main h1, main h2, main h3, main p, main li, main a")].filter((e) => { for (let n: Element | null = e; n; n = n.parentElement) { if (n.closest(".panel, details, dialog")) return false; const s = getComputedStyle(n); if (Number(s.opacity) < 0.9 || /inset\((?!0)/.test(s.clipPath)) return true; } return false; }).map((e) => e.textContent?.slice(0, 50)));
  expect(hidden).toEqual([]); expect(errors).toEqual([]); await c.close();
});

test("booking suggests the earliest times and keeps the details when the language changes", async ({ page }) => {
  await page.goto("/en/book?treatment=dental-implants"); await expect(page.getByText(/Next free/).first()).toBeVisible();
  await page.locator("main ul button").first().click(); await page.locator("[data-early]").first().click();
  await page.fill("#bk-name", "Kept Details"); await page.fill("#bk-phone", "9876500001");
  // The step marker must not be hidden under the sticky header.
  const [nav, head] = await Promise.all([page.locator("main nav").first().boundingBox(), page.locator("header").first().boundingBox()]); expect(nav!.y).toBeGreaterThanOrEqual(head!.y + head!.height - 1);
  await page.locator("header").getByRole("button", { name: "ગુજરાતી" }).first().click(); await page.waitForURL(/\/gu\/book/);
  await expect(page.locator("#bk-name")).toHaveValue("Kept Details"); await expect(page.locator("#bk-phone")).toHaveValue("9876500001");
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); expect(stored).not.toContain("Kept Details");
});

test("the phone bar offers booking, a call, WhatsApp and directions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto("/hi"); const b = extraByLocale.hi.bar, bar = page.locator("nav.fixed");
  await expect(bar.getByRole("link", { name: b.book })).toHaveAttribute("href", "/hi/book"); await expect(bar.getByRole("link", { name: b.call })).toHaveAttribute("href", "tel:+919724976002");
  await expect(bar.getByRole("link", { name: b.chat })).toHaveAttribute("href", "https://wa.me/919724976002"); await expect(bar.getByRole("link", { name: b.go })).toHaveAttribute("href", /google\.com\/maps\/dir/);
});

test("the picture viewer zooms, moves between pictures and closes", async ({ page }) => {
  const v = extraByLocale.en.view; await page.goto("/en/gallery"); await page.locator("main figure button").first().click(); const d = page.locator("dialog.viewer"); await expect(d).toBeVisible();
  const first = await d.locator("img").getAttribute("src"); await d.getByRole("button", { name: v.zoomIn }).click(); await expect(d.locator("img")).toHaveAttribute("style", /scale\(1\.5\)/);
  await d.getByRole("button", { name: v.next }).click(); await expect(d.locator("img")).not.toHaveAttribute("src", first!); await expect(d.locator("img")).toHaveAttribute("style", /scale\(1\)/);
  await page.keyboard.press("Escape"); await expect(d).toBeHidden();
});

test("reception confirms a waiting request from the overview", async ({ page }) => {
  await page.goto("/demo"); await page.getByRole("button", { name: /reception/i }).first().click(); await page.waitForURL(/\/admin/);
  const b = page.getByRole("button", { name: /^Confirm / }).first(); await b.click(); await page.locator("dialog[open]").getByRole("button", { name: "Confirm appointment" }).click();
  await expect(page.getByText("Appointment confirmed.")).toBeVisible();
});
