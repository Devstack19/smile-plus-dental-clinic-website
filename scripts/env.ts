import { existsSync } from "node:fs";
const f = process.env.ENV_FILE ?? ".env.local";
if (existsSync(f)) process.loadEnvFile(f);
