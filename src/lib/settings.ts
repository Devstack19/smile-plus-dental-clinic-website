import { sql, type Tx } from "./db";
import { bookingDefaults, clinic } from "@/config/clinic";

export type BookingSettings = { -readonly [K in keyof typeof bookingDefaults]: (typeof bookingDefaults)[K] extends boolean ? boolean : number };
export type ProfileSettings = { phone: string; email: string; grievanceOfficer: string; notice: string; showTraining: boolean };
export const profileDefaults: ProfileSettings = { phone: clinic.phone, email: clinic.email, grievanceOfficer: clinic.grievanceOfficer, notice: "", showTraining: true };

async function read<T extends object>(key: string, defaults: T, tx: Tx): Promise<T> {
  const [r] = await tx`select value from settings where key = ${key}`;
  return { ...defaults, ...(r?.value ?? {}) };
}
export const getBookingSettings = (tx: Tx = sql) => read<BookingSettings>("booking", bookingDefaults, tx);
export const getProfile = (tx: Tx = sql) => read<ProfileSettings>("profile", profileDefaults, tx);
export const saveSetting = (key: "booking" | "profile", value: object, tx: Tx = sql) =>
  tx`insert into settings (key, value) values (${key}, ${tx.json(value as never)}) on conflict (key) do update set value = excluded.value, updated_at = now()`;
