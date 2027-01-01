/** Refuses to serve when the environment and the database disagree about being a demonstration or a live clinic. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { sql } = await import("./lib/db");
  const { appSecret, isDemo } = await import("./lib/env");
  appSecret();
  const [m] = await sql`select value from app_meta where key = 'mode'`;
  const want = isDemo() ? "demo" : "production";
  if (m?.value !== want) throw new Error(`APP_MODE is "${want}" but the database is stamped "${m?.value}". Refusing to start.`);
}
