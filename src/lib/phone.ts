/** Normalises Indian mobile input to +91XXXXXXXXXX, or returns null. */
export function normalisePhone(v: string): string | null {
  const digits = v.replace(/[^\d]/g, "").replace(/^0+/, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? `+91${ten}` : null;
}
export const showPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
export const maskPhone = (p: string) => p.replace(/\d(?=\d{4})/g, "•");
