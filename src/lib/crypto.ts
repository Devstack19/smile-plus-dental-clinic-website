import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { appSecret } from "./env";

const derive = (purpose: string) => Buffer.from(hkdfSync("sha256", Buffer.from(appSecret(), "base64"), "smile-plus", purpose, 32));

// ── Passwords: scrypt N=2^17, r=8, p=1 (OWASP recommended parameters) ──
const N = 131072, R = 8, P = 1;
const kdf = (pw: string, salt: Buffer, n = N, r = R, p = P) =>
  new Promise<Buffer>((res, rej) => scrypt(pw.normalize("NFKC"), salt, 32, { N: n, r, p, maxmem: 256 * n * r }, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${(await kdf(pw, salt)).toString("base64")}`;
}
const DUMMY = `scrypt$${N}$${R}$${P}$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(32).toString("base64")}`;
/** Always does the full work, even with no stored hash, so timing does not reveal whether an account exists. */
export async function verifyPassword(pw: string, stored: string | null) {
  const [, n, r, p, salt, key] = (stored ?? DUMMY).split("$");
  const got = await kdf(pw, Buffer.from(salt, "base64"), +n, +r, +p);
  return timingSafeEqual(got, Buffer.from(key, "base64")) && stored !== null;
}

// ── Authenticated encryption for files and MFA secrets ──
export function encrypt(data: Buffer, purpose: string): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", derive(purpose), iv);
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function decrypt(blob: Buffer, purpose: string): Buffer {
  const d = createDecipheriv("aes-256-gcm", derive(purpose), blob.subarray(0, 12));
  d.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
}

// ── Tokens and signatures ──
export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");
const AMBIGUOUS_FREE = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const randomCode = (n: number) => Array.from({ length: n }, () => AMBIGUOUS_FREE[randomInt(AMBIGUOUS_FREE.length)]).join("");
export const bookingReference = () => `SP-${randomCode(4)}-${randomCode(4)}`;

export const safeEqual = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};
const sign = (v: string) => createHmac("sha256", derive("links")).update(v).digest("base64url");

/** Expiring link to a private document. Holding the link is not enough: the route also checks the session. */
export function signedDocUrl(kind: string, id: string, ttlSeconds = 600) {
  const e = Math.floor(Date.now() / 1000) + ttlSeconds;
  return `/api/doc/${kind}/${id}?e=${e}&s=${sign(`${kind}:${id}:${e}`)}`;
}
export function verifyDocSignature(kind: string, id: string, e: string | null, s: string | null) {
  if (!e || !s || !/^\d+$/.test(e) || +e < Date.now() / 1000) return false;
  return safeEqual(s, sign(`${kind}:${id}:${e}`));
}

// ── TOTP (RFC 6238, SHA-1, 30 s, 6 digits) ──
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const base32 = (b: Buffer) => {
  let bits = "", out = "";
  for (const x of b) bits += x.toString(2).padStart(8, "0");
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
};
export const newTotpSecret = () => randomBytes(20);
export function totp(secret: Buffer, at = Date.now(), offset = 0) {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(Math.floor(at / 30000) + offset));
  const h = createHmac("sha1", secret).update(c).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
export const verifyTotp = (secret: Buffer, code: string, at = Date.now()) => [-1, 0, 1].some((o) => safeEqual(totp(secret, at, o), code));
