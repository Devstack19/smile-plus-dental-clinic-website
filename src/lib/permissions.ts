export type Role = "admin" | "dentist" | "receptionist" | "patient";
export type Capability =
  | "appointments" | "patients" | "clinical.read" | "clinical.write" | "billing" | "billing.discount" | "billing.void"
  | "inventory" | "catalogue" | "content" | "compliance" | "users" | "settings" | "audit" | "reports" | "notifications" | "messages";

const MAP: Record<Exclude<Role, "patient">, Capability[]> = {
  admin: ["appointments", "patients", "clinical.read", "billing", "billing.discount", "billing.void", "inventory", "catalogue", "content", "compliance", "users", "settings", "audit", "reports", "notifications", "messages"],
  dentist: ["appointments", "patients", "clinical.read", "clinical.write", "billing", "billing.discount", "inventory", "reports", "notifications"],
  receptionist: ["appointments", "patients", "billing", "inventory", "notifications", "messages"],
};

/** Clinical records need a linked, active dentist profile. Being an administrator is not enough to write or approve them. */
export function can(u: { role: Role; doctor_id?: string | null }, cap: Capability): boolean {
  if (u.role === "patient") return false;
  if (cap === "clinical.write") return !!u.doctor_id;
  return MAP[u.role].includes(cap);
}
