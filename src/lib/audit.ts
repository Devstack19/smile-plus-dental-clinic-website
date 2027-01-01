import "server-only";
import { sql, type Tx } from "./db";
import { clientIp, type SessionUser } from "./auth";

/** Never put clinical content in `detail`: the log records that something happened, not what the record says. */
export async function audit(u: SessionUser | { name: string; role: string; id?: null }, action: string, entity: string, entityId?: string | null, detail?: Record<string, unknown>, tx: Tx = sql) {
  await tx`insert into audit_logs (actor_id, actor_name, actor_role, action, entity, entity_id, detail, ip)
    values (${u.id ?? null}, ${u.name}, ${u.role}, ${action}, ${entity}, ${entityId ?? null}, ${detail ? tx.json(detail as never) : null}, ${await clientIp()})`;
}
export const visitor = { name: "Website visitor", role: "public", id: null } as const;
