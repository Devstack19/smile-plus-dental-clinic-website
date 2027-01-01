import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env.test.local")) process.loadEnvFile(".env.test.local");
if (!/_test\b/.test(process.env.DATABASE_URL ?? "")) throw new Error("E2E tests need a disposable database whose name ends in _test. See README, Tests.");
const demo = { ...process.env, APP_MODE: "demo", SITE_URL: "http://localhost:3100" } as Record<string, string>;
const prod = process.env.PROD_TEST_DATABASE_URL;
// The data is rebuilt before each server starts, because the server checks its database on start.
const start = (port: number, db: string) => ({ command: `npx tsx tests/e2e/setup.ts ${db} && npx next start -p ${port}`, url: `http://localhost:${port}/api/health`, reuseExistingServer: !!process.env.E2E_REUSE, timeout: 60_000 });
/** Run `npm run build` first. Two servers are tested: presentation mode on 3100 and live mode, with real sign-in, on 3200. */
export default defineConfig({
  testDir: "tests/e2e", fullyParallel: false, workers: 4, timeout: 60_000, reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", locale: "en-IN", timezoneId: "America/New_York", screenshot: "only-on-failure", contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "main", testIgnore: [/reset\.spec/, /live\.spec/] },
    ...(prod ? [{ name: "live", testMatch: /live\.spec/, use: { baseURL: "http://localhost:3200" } }] : []),
    { name: "reset", testMatch: /reset\.spec/, dependencies: ["main"] },
  ],
  webServer: [{ ...start(3100, "demo"), env: demo }, ...(prod ? [{ ...start(3200, "live"), env: { ...demo, APP_MODE: "production", DATABASE_URL: prod, SITE_URL: "http://localhost:3200" } }] : [])],
});
