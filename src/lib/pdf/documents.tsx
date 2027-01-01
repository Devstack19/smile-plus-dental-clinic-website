import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { clinic } from "@/config/clinic";
import { messages, type Locale } from "@/i18n";
import { isDemo } from "@/lib/env";
import { showPhone } from "@/lib/phone";
import { fmtDate, fmtDateLong, fmtDateTime, fmtTime } from "@/lib/time";

const asset = (p: string) => path.join(process.cwd(), "assets", p);
for (const f of ["Mukta", "MuktaVaani"]) Font.register({ family: f, fonts: [{ src: asset(`fonts/${f}-Regular.ttf`) }, { src: asset(`fonts/${f}-Bold.ttf`), fontWeight: 700 }] });
Font.registerHyphenationCallback((w) => [w]);

/** Both families share one Latin design. The second supplies Gujarati, which the first does not contain. */
const s = StyleSheet.create({
  page: { paddingTop: 36, paddingHorizontal: 44, paddingBottom: 74, fontFamily: ["Mukta", "MuktaVaani"], fontSize: 10.5, lineHeight: 1.45, color: "#202523" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 1.5, borderBottomColor: "#b89a6a", paddingBottom: 12, marginBottom: 18 },
  logo: { width: 128 }, right: { textAlign: "right" }, soft: { color: "#4d5451" }, bold: { fontWeight: 700 }, h1: { fontSize: 20, fontWeight: 700, lineHeight: 1.25, marginBottom: 10 }, h2: { fontSize: 12.5, fontWeight: 700, color: "#6b5238", marginTop: 14, marginBottom: 4 },
  row: { flexDirection: "row", borderBottomWidth: 0.6, borderBottomColor: "#d8d4ca", paddingVertical: 5 }, k: { width: 130, color: "#4d5451" }, v: { flex: 1, fontWeight: 700 },
  foot: { position: "absolute", bottom: 26, left: 44, right: 44, borderTopWidth: 0.6, borderTopColor: "#d8d4ca", paddingTop: 6, fontSize: 8.5, color: "#4d5451", flexDirection: "row", justifyContent: "space-between" },
  mark: { position: "absolute", top: 380, left: 20, right: 20, textAlign: "center", fontSize: 54, lineHeight: 1, fontWeight: 700, color: "#9a3a2a", opacity: 0.13, transform: "rotate(-32deg)" },
  band: { backgroundColor: "#f6efdf", padding: 8, marginBottom: 12, color: "#6b5238", fontWeight: 700 },
});

export type PdfDoctor = { name: string; qualification: string | null; registration: string | null };
function Sheet({ title, lang = "en", mark, band, children }: { title: string; lang?: string; mark?: string; band?: string; children: React.ReactNode }) {
  const demo = isDemo(), water = mark ?? (demo ? "DEMONSTRATION" : undefined);
  return (
    <Document title={title} author={clinic.name} language={lang}>
      <Page size="A4" style={s.page}>
        <View style={s.head} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={asset("wordmark.png")} style={s.logo} />
          <View style={s.right}><Text style={s.bold}>{clinic.name}</Text><Text style={s.soft}>{clinic.address.line1}</Text><Text style={s.soft}>{clinic.address.city}, {clinic.address.state} {clinic.address.postalCode}. {showPhone(clinic.phone)}</Text></View>
        </View>
        {(band || demo) && <Text style={s.band}>{band ?? "Demonstration document. The people and details here are fictional. Not valid for any use."}</Text>}
        <Text style={s.h1}>{title}</Text>
        {children}
        <View style={s.foot} fixed><Text>{demo ? "Demonstration document, not valid for any use" : clinic.name}</Text><Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} /></View>
        {water && <Text style={s.mark} fixed>{water}</Text>}
      </Page>
    </Document>
  );
}
const Rows = ({ rows }: { rows: [string, string | null | undefined][] }) => <View>{rows.filter(([, v]) => v).map(([k, v]) => <View key={k} style={s.row} wrap={false}><Text style={s.k}>{k}</Text><Text style={s.v}>{v}</Text></View>)}</View>;
const money = (p: number) => `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2 }).format(p / 100)}`;
const Cell = ({ w, children, right, bold }: { w?: number; children: React.ReactNode; right?: boolean; bold?: boolean }) => <Text style={{ ...(w ? { width: w } : { flex: 1 }), paddingRight: 6, ...(right ? { textAlign: "right" } : {}), ...(bold ? { fontWeight: 700 } : {}) }}>{children}</Text>;

export function appointmentPdf(a: { reference: string; status: string; starts_at: Date; treatment: string; doctor: string; patient: string; locale: Locale }) {
  const m = messages(a.locale), b = m.booking;
  return renderToBuffer(
    <Sheet title={a.status === "pending" ? b.pendingTitle : a.status === "confirmed" ? b.confirmedTitle : m.status.labels[a.status as "cancelled"]} lang={a.locale}>
      {a.status === "pending" && <Text style={{ marginBottom: 10 }}>{b.pendingText}</Text>}
      <Rows rows={[[b.reference, a.reference], [b.summary.when, `${fmtDateLong(a.starts_at, a.locale)}, ${fmtTime(a.starts_at, a.locale)}`], [b.summary.treatment, a.treatment], [b.summary.doctor, a.doctor], [b.summary.patient, a.patient], [b.summary.where, `${clinic.address.line1}, ${clinic.address.line2}, ${clinic.address.city} ${clinic.address.postalCode}`]]} />
      <Text style={{ marginTop: 10 }}>{m.home.landmarks}</Text><Text style={{ marginTop: 6 }}>{b.keepRef}</Text><Text style={{ marginTop: 6, color: "#4d5451" }}>{b.clinicTz} {fmtDateTime(new Date(), a.locale)}</Text>
    </Sheet>);
}

import type { RxItem } from "./types";
export function prescriptionPdf(r: { rx_no: string; version: number; status: string; rx_date: string; patient: string; patient_no: string; age: string | null; doctor: PdfDoctor; clinical_notes: string | null; items: RxItem[]; advice: string | null; follow_up_on: string | null; approved_name: string | null; approved_at: Date | null }) {
  const mark = r.status === "draft" ? "DRAFT" : r.status === "superseded" ? "SUPERSEDED" : undefined;
  return renderToBuffer(
    <Sheet title="Prescription" mark={mark} band={isDemo() ? "Demonstration prescription. Not valid for dispensing. All names and details are fictional." : r.status === "draft" ? "Draft. Not approved by a dentist and not valid." : r.status === "superseded" ? "Replaced by a newer version. Do not dispense." : undefined}>
      <Rows rows={[["Prescription", `${r.rx_no}, version ${r.version}`], ["Date", fmtDate(r.rx_date)], ["Patient", `${r.patient}${r.age ? `, ${r.age}` : ""}`], ["Patient number", r.patient_no], ["Dentist", `${r.doctor.name}${r.doctor.qualification ? `, ${r.doctor.qualification}` : ""}`], ["Registration number", r.doctor.registration ?? "Not verified"]]} />
      {r.clinical_notes && <><Text style={s.h2}>Clinical notes</Text><Text>{r.clinical_notes}</Text></>}
      <Text style={s.h2}>Medicines</Text>
      {r.items.map((i, n) => <View key={n} style={s.row} wrap={false}><Text style={{ width: 22 }}>{n + 1}.</Text><View style={{ flex: 1 }}><Text style={s.bold}>{i.medicine}{i.strength ? `, ${i.strength}` : ""}</Text><Text>{[i.dose, i.frequency, i.duration].filter(Boolean).join(", ")}</Text>{i.instructions && <Text style={s.soft}>{i.instructions}</Text>}</View></View>)}
      {!r.items.length && <Text>None</Text>}
      {r.advice && <><Text style={s.h2}>Advice</Text><Text>{r.advice}</Text></>}
      {r.follow_up_on && <><Text style={s.h2}>Follow-up</Text><Text>{fmtDate(r.follow_up_on)}</Text></>}
      <View style={{ marginTop: 46, alignSelf: "flex-end", width: 220 }} wrap={false}><View style={{ borderTopWidth: 1, borderTopColor: "#202523", paddingTop: 4 }}><Text style={s.bold}>{isDemo() ? "No signature: demonstration only" : "Dentist’s signature (sign by hand)"}</Text><Text style={s.soft}>{r.approved_at ? `Approved in the clinic system by ${r.approved_name}, ${fmtDateTime(r.approved_at)}. This record of approval is not a signature.` : "Not yet approved"}</Text></View></View>
    </Sheet>);
}

export type InvoicePdf = { number: string; kind: string; status: string; issue_date: string; due_date: string | null; patient: string; patient_no: string; doctor: PdfDoctor | null; items: { description: string; tooth: string | null; quantity: number; unit_price: number; tax_percent: number }[]; subtotal: number; discount: number; tax: number; total: number; paid: number; notes: string | null };
export function invoicePdf(i: InvoicePdf) {
  const est = i.kind === "estimate", line = (k: string, v: number, bold = false) => <View key={k} style={{ flexDirection: "row", paddingVertical: 3 }}><Cell bold={bold}>{k}</Cell><Cell w={100} right bold={bold}>{money(v)}</Cell></View>;
  return renderToBuffer(
    <Sheet title={est ? "Treatment estimate" : "Invoice"} mark={i.status === "void" ? "VOID" : i.status === "draft" ? "DRAFT" : undefined}>
      <Rows rows={[[est ? "Estimate" : "Invoice", i.number], ["Date", fmtDate(i.issue_date)], ["Due", i.due_date && fmtDate(i.due_date)], ["Patient", `${i.patient}, ${i.patient_no}`], ["Dentist", i.doctor && `${i.doctor.name}${i.doctor.registration ? `, registration ${i.doctor.registration}` : ""}`]]} />
      <View style={{ ...s.row, marginTop: 16, borderBottomColor: "#b89a6a", borderBottomWidth: 1.2 }}><Cell bold>Treatment</Cell><Cell w={60} bold>Tooth</Cell><Cell w={40} right bold>Qty</Cell><Cell w={80} right bold>Rate</Cell><Cell w={90} right bold>Amount</Cell></View>
      {i.items.map((x, n) => <View key={n} style={s.row} wrap={false}><Cell>{x.description}</Cell><Cell w={60}>{x.tooth ?? ""}</Cell><Cell w={40} right>{x.quantity}</Cell><Cell w={80} right>{money(x.unit_price)}</Cell><Cell w={90} right>{money(x.unit_price * x.quantity)}</Cell></View>)}
      <View style={{ width: 250, alignSelf: "flex-end", marginTop: 10 }} wrap={false}>{line("Subtotal", i.subtotal)}{i.discount > 0 && line("Discount", -i.discount)}{i.tax > 0 && line("Tax", i.tax)}{line("Total", i.total, true)}{!est && line("Paid", i.paid)}{!est && line("Balance", i.total - i.paid, true)}</View>
      {i.notes && <><Text style={s.h2}>Notes</Text><Text>{i.notes}</Text></>}
      {est && <Text style={{ marginTop: 16 }}>This is an estimate, not a bill. The cost can change if the treatment changes. We will explain any new cost and ask for your agreement first.</Text>}
    </Sheet>);
}
export function receiptPdf(r: { receipt_no: string; paid_at: Date; amount: number; method: string; reference: string | null; status: string; simulated: boolean; invoice: string; total: number; paid: number; patient: string; patient_no: string; registration: string | null }) {
  return renderToBuffer(
    <Sheet title="Payment receipt" mark={r.status === "reversed" ? "REVERSED" : undefined} band={r.simulated ? "Simulated payment. No money was received." : undefined}>
      <Rows rows={[["Receipt", r.receipt_no], ["Received on", fmtDateTime(r.paid_at)], ["Received from", `${r.patient}, ${r.patient_no}`], ["Amount", money(r.amount)], ["Method", r.method === "upi" ? "UPI" : r.method[0].toUpperCase() + r.method.slice(1)], ["Reference", r.reference], ["For invoice", r.invoice], ["Invoice total", money(r.total)], ["Balance now", money(r.total - r.paid)], ["Dentist registration", r.registration]]} />
    </Sheet>);
}
