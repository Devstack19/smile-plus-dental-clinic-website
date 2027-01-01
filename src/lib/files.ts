import "server-only";
import { sql, type Tx } from "./db";
import { decrypt, encrypt, sha256 } from "./crypto";
import { isDemo } from "./env";

/** Type is decided by the file's leading bytes, never by its name or the browser's claim. */
const SIGS: [string, (b: Buffer) => boolean][] = [
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/png", (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ["image/webp", (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP"],
  ["application/pdf", (b) => b.subarray(0, 5).toString("latin1") === "%PDF-"],
];
export const MAX_BYTES = 4 * 1024 * 1024;
export type Category = "xray" | "photo" | "consent" | "document" | "compliance" | "gallery";

export async function saveFile(f: File, o: { category: Category; patientId?: string; label?: string; isPublic?: boolean; shared?: boolean; userId?: string }, tx: Tx = sql): Promise<string> {
  const limit = isDemo() ? MAX_BYTES / 2 : MAX_BYTES;
  if (!f.size) throw new UploadError("Choose a file first.");
  if (f.size > limit) throw new UploadError(`The file is larger than ${limit / 1048576} MB.`);
  const buf = Buffer.from(await f.arrayBuffer());
  const mime = SIGS.find(([, t]) => t(buf))?.[0];
  if (!mime || (o.category === "gallery" && mime === "application/pdf")) throw new UploadError(o.category === "gallery" ? "Use a JPEG, PNG or WebP picture." : "Use a JPEG, PNG, WebP or PDF file.");
  const [r] = await tx`insert into files ${tx({
    category: o.category, patient_id: o.patientId ?? null, label: o.label?.slice(0, 120) || null, filename: f.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(-120) || "file", mime, size: buf.length, sha256: sha256(buf),
    content: encrypt(buf, "files"), is_public: !!o.isPublic, shared_with_patient: !!o.shared, uploaded_by: o.userId ?? null,
  })} returning id`;
  return r.id;
}
export class UploadError extends Error {}
export async function readFile(id: string) {
  const [f] = await sql`select * from files where id = ${id}`;
  return f ? { ...f, data: decrypt(f.content, "files") } as unknown as { id: string; patient_id: string | null; category: Category; filename: string; mime: string; is_public: boolean; shared_with_patient: boolean; data: Buffer } : null;
}
