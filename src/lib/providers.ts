/** Outbound message providers. Each returns the provider's id, or an error that says whether a retry makes sense. */
type N = { recipient: string; template: string; locale: string; body: string; params: string[] };
type Result = { id?: string; error?: string; retry?: boolean };

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Record<string, unknown> };
}
const failed = (name: string, status: number): Result => ({ error: `${name} returned HTTP ${status}`, retry: status === 429 || status >= 500 });

/** WhatsApp Cloud API. Business-initiated messages need approved templates named like ours, one per language. */
export async function sendWhatsApp(n: N): Promise<Result> {
  const { WHATSAPP_PHONE_NUMBER_ID: id, WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_API_VERSION: v = "v23.0" } = process.env;
  if (!id || !token) return { error: "WhatsApp is not configured", retry: false };
  const r = await post(`https://graph.facebook.com/${v}/${id}/messages`, { authorization: `Bearer ${token}` }, {
    messaging_product: "whatsapp", to: n.recipient.replace("+", ""), type: "template",
    template: { name: `smileplus_${n.template}`, language: { code: n.locale }, components: n.params.length ? [{ type: "body", parameters: n.params.map((text) => ({ type: "text", text })) }] : [] },
  });
  return r.status === 200 ? { id: (r.json.messages as { id: string }[] | undefined)?.[0]?.id } : failed("WhatsApp", r.status);
}

/** MSG91 Flow API. India requires every SMS template to be registered on the DLT platform. */
export async function sendSms(n: N): Promise<Result> {
  const { MSG91_AUTH_KEY: key, MSG91_FLOW_IDS: flows } = process.env;
  const flow = flows ? (JSON.parse(flows) as Record<string, string>)[`${n.template}_${n.locale}`] ?? (JSON.parse(flows) as Record<string, string>)[n.template] : undefined;
  if (!key || !flow) return { error: "SMS is not configured for this message", retry: false };
  const vars = Object.fromEntries(n.params.map((p, i) => [`var${i + 1}`, p]));
  const r = await post("https://control.msg91.com/api/v5/flow", { authkey: key }, { template_id: flow, recipients: [{ mobiles: n.recipient.replace("+", ""), ...vars }] });
  return r.status === 200 && r.json.type === "success" ? { id: String(r.json.message) } : failed("SMS provider", r.status);
}

export async function sendEmail(n: N): Promise<Result> {
  const { RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  if (!key || !from) return { error: "Email is not configured", retry: false };
  const r = await post("https://api.resend.com/emails", { authorization: `Bearer ${key}` }, { from, to: [n.recipient], subject: "Smile Plus Dental Clinic", text: n.body });
  return r.status === 200 ? { id: String(r.json.id) } : failed("Email provider", r.status);
}
