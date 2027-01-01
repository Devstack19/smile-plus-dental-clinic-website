import { execFileSync } from "node:child_process";
/** Gives each run fresh fictional data, and an empty live-mode database with one known administrator and dentist. */
const run = (script: string, env: Record<string, string>, ...args: string[]) => execFileSync("npx", ["tsx", "--conditions=react-server", script, ...args], { env: { ...process.env, ENV_FILE: "none", ...env } as never, stdio: "pipe" });
if (process.argv[2] === "demo") { run("scripts/migrate.ts", {}); run("scripts/seed-demo.ts", {}); }
else {
  const live = { APP_MODE: "production", STAFF_PASSWORD: "correct horse battery" };
  run("tests/e2e/wipe-live.ts", live); run("scripts/migrate.ts", live); run("scripts/bootstrap-production.ts", live);
  run("scripts/create-admin.ts", live, "--email", "owner@example.com", "--name", "Test Owner"); run("scripts/create-admin.ts", live, "--email", "desk@example.com", "--name", "Test Desk", "--role", "receptionist");
}
