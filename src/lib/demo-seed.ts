import { sql, type Tx } from "./db";
import { seedBase } from "./base-seed";
import { bookingReference } from "./crypto";
import { addDays, fromIst, istDate, weekdayOf } from "./time";
import { totals } from "./money";

/** Everything in this file is invented. It can only ever run against a database stamped "demo". */
export const DEMO = {
  admin: "d0000000-0000-4000-8000-000000000001", dentist: "d0000000-0000-4000-8000-000000000002",
  receptionist: "d0000000-0000-4000-8000-000000000003", patient: "d0000000-0000-4000-8000-000000000004",
  doctor1: "d0000000-0000-4000-8000-000000000011", doctor2: "d0000000-0000-4000-8000-000000000012",
};
const NAMES = ["Asha Sample", "Bharat Example", "Chhaya Demo", "Dinesh Sample", "Esha Example", "Farhan Demo", "Gita Sample", "Harish Example", "Ila Demo", "Jatin Sample", "Kavya Example", "Lalit Demo", "Meera Sample", "Nasreen Example", "Om Demo", "Pooja Sample", "Rafiq Example", "Sonal Demo", "Tushar Sample", "Uma Example", "Vikram Demo", "Yasmin Sample", "Zubin Example", "Anil Demo"];
const day = (n: number) => addDays(istDate(), n);

export async function seedDemo() {
  const [m] = await sql`select value from app_meta where key = 'mode'`;
  if (m?.value !== "demo") throw new Error("This database is not stamped as a demonstration database");
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(727002)`;
    const sessions = await tx`select s.* from sessions s where s.user_id in ${tx([DEMO.admin, DEMO.dentist, DEMO.receptionist, DEMO.patient])}`;
    await tx`truncate settings, counters, patients, users, sessions, portal_invites, doctors, clinic_hours, doctor_availability, blocked_periods, treatments, appointments, appointment_events, files,
      medical_histories, visits, tooth_records, treatment_plans, consents, prescriptions, audit_logs, invoices, invoice_items, payments, suppliers, inventory_items, inventory_batches, purchases, stock_movements,
      equipment, maintenance_logs, notifications, articles, faqs, gallery_items, compliance_documents, employees, waste_logs, messages, privacy_requests cascade`;
    await seedBase(tx, DEMO.doctor1);
    await build(tx);
    for (const s of sessions) await tx`insert into sessions ${tx(s as never)}`;
  });
}

async function build(tx: Tx) {
  let x = 20270101;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pickOf = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

  // ── People ──
  const patients = await tx`insert into patients ${tx(NAMES.map((name, i) => ({
    patient_no: `SPD-${String(i + 1).padStart(5, "0")}`, name: `${name}`, phone: `+9190000000${String(i + 10).padStart(2, "0")}`, email: i % 3 ? null : `patient${i + 1}@example.com`,
    dob: `${1950 + ((i * 7) % 62)}-${String((i % 12) + 1).padStart(2, "0")}-${String(((i * 5) % 27) + 1).padStart(2, "0")}`, gender: i % 2 ? "male" : "female", address: "Fictional address, Anand",
    preferred_locale: (["gu", "en", "hi"] as const)[i % 3], medical_alert: i === 0 ? "Penicillin allergy (fictional)" : i === 5 ? "Takes a blood thinner (fictional)" : null,
    consent_whatsapp: i % 5 !== 4, consent_sms: i % 4 === 0, consent_email: i % 3 === 0, consent_updated_at: new Date(), is_demo: true, created_at: fromIst(day(-90 + i * 4), "10:00"),
  })))} returning id, name, preferred_locale, phone`;
  await tx`insert into counters (name, value) values ('patient', ${NAMES.length})`;
  const users = [
    { id: DEMO.admin, role: "admin", name: "Demo Administrator", email: "admin@demo.invalid", patient_id: null },
    { id: DEMO.dentist, role: "dentist", name: "Demo Dentist", email: "dentist@demo.invalid", patient_id: null },
    { id: DEMO.receptionist, role: "receptionist", name: "Demo Reception", email: "reception@demo.invalid", patient_id: null },
    { id: DEMO.patient, role: "patient", name: patients[0].name, email: null, patient_id: patients[0].id },
  ];
  await tx`insert into users ${tx(users.map((u) => ({ ...u, phone: u.role === "patient" ? patients[0].phone : null })))}`;
  // The second dentist is invented so the "choose a dentist" step can be shown. The demo dentist signs records as this profile, never as Dr. Dewani.
  await tx`insert into doctors (id, user_id, name, qualification, registration_number, registration_council, registration_verified, accepts_online, sort)
    values (${DEMO.doctor2}, ${DEMO.dentist}, 'Dr. Demo Associate (fictional)', 'Demonstration profile', 'DEMO-0000', 'Demonstration only', false, true, 1)`;
  for (const wd of [1, 3, 5]) await tx`insert into doctor_availability (doctor_id, weekday, starts, ends) values (${DEMO.doctor2}, ${wd}, '10:00', '13:00'), (${DEMO.doctor2}, ${wd}, '16:00', '19:00')`;
  await tx`insert into blocked_periods (kind, starts_on, ends_on, reason) values ('holiday', ${day(12)}, ${day(12)}, 'Sample clinic holiday')`;
  await tx`insert into blocked_periods (kind, starts_on, ends_on, start_time, end_time, reason) values ('block', ${day(3)}, ${day(3)}, '13:00', '15:00', 'Sample staff meeting')`;

  // ── Appointments, about 75 days back and 14 ahead ──
  const treatments = await tx`select id, slug, name_en, duration_minutes from treatments where bookable`;
  const fee: Record<string, number> = { consultation: 20000, "root-canal-treatment": 450000, "dental-implants": 2800000, "cosmetic-dentistry": 600000 };
  let inv = 0, rcpt = 0;
  const fy = (d: string) => { const y = +d.slice(0, 4), m = +d.slice(5, 7); const s = m >= 4 ? y : y - 1; return `${String(s).slice(2)}${String(s + 1).slice(2)}`; };
  for (let offset = -75; offset <= 14; offset++) {
    const date = day(offset), wd = weekdayOf(date);
    if (offset === 12) continue;
    const used = new Set<string>();
    const count = wd === 0 ? 1 : offset > 0 ? Math.max(1, 5 - Math.floor(offset / 3)) : 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < count; k++) {
      const second = [1, 3, 5].includes(wd) && k % 3 === 2;
      const time = second ? pickOf(["10:00", "11:00", "12:00", "16:00", "17:00"]) : wd === 0 ? "10:00" : pickOf(["09:30", "10:30", "11:30", "15:30", "16:30", "17:30", "18:30"]);
      const key = `${second}${time}`;
      const p = pickOf([...patients]);
      if (used.has(key) || used.has(p.id)) continue;
      used.add(key).add(p.id);
      const t = rnd() < 0.5 ? treatments.find((z) => z.slug === "consultation")! : pickOf([...treatments]);
      const start = fromIst(date, time), past = start.getTime() < Date.now();
      const status = past ? (offset === 0 ? (start.getTime() > Date.now() - 36e5 ? "checked_in" : "completed") : rnd() < 0.08 ? "no_show" : rnd() < 0.1 ? "cancelled" : "completed") : rnd() < 0.3 ? "pending" : "confirmed";
      const doctor = second ? DEMO.doctor2 : DEMO.doctor1;
      const [a] = await tx`insert into appointments ${tx({
        reference: bookingReference(), patient_id: p.id, doctor_id: doctor, treatment_id: t.id, starts_at: start, ends_at: new Date(start.getTime() + t.duration_minutes * 6e4), status,
        source: pickOf(["website", "reception", "phone"]), is_follow_up: k === 1 && rnd() < 0.5, consent_at: new Date(Math.min(start.getTime() - 2 * 864e5, Date.now() - 36e5)), created_at: new Date(Math.min(start.getTime() - 2 * 864e5, Date.now() - 36e5)),
        cancel_reason: status === "cancelled" ? "Sample reason" : null,
      })} returning id, reference`;
      await tx`insert into appointment_events (appointment_id, event, actor) values (${a.id}, 'requested', 'Demo data')`;
      if (status !== "completed") continue;
      inv++;
      const price = fee[t.slug], discount = rnd() < 0.15 ? Math.round(price / 10) : 0;
      const sum = totals([{ quantity: 1, unit_price: price, tax_percent: 0 }], discount);
      const [i] = await tx`insert into invoices ${tx({
        number: `INV-${fy(date)}-${String(inv).padStart(4, "0")}`, kind: "invoice", patient_id: p.id, doctor_id: doctor, issue_date: date, due_date: addDays(date, 15), status: "issued",
        ...sum, discount_reason: discount ? "Sample discount" : null, discount_by: discount ? DEMO.admin : null, created_by: DEMO.receptionist, created_at: start,
      })} returning id`;
      await tx`insert into invoice_items (invoice_id, treatment_id, description, quantity, unit_price) values (${i.id}, ${t.id}, ${t.name_en}, 1, ${price})`;
      const part = rnd() < 0.2 ? 0 : rnd() < 0.3 ? Math.round(sum.total / 200) * 100 : sum.total;
      if (part) {
        rcpt++;
        await tx`insert into payments ${tx({ receipt_no: `RCP-${fy(date)}-${String(rcpt).padStart(4, "0")}`, invoice_id: i.id, amount: part, method: pickOf(["cash", "upi", "upi", "card"]), status: "captured", simulated: true, received_by: DEMO.receptionist, paid_at: start })}`;
      }
    }
  }
  await tx`insert into counters (name, value) values (${`INV-${fy(day(0))}`}, ${inv}), (${`RCP-${fy(day(0))}`}, ${rcpt}), (${`RX-${fy(day(0))}`}, 2)`;

  // ── A guaranteed upcoming visit for the demo patient ──
  const consult = treatments.find((z) => z.slug === "consultation")!;
  let n = 2; while ([0].includes(weekdayOf(day(n)))) n++;
  const asha = patients[0].id;
  await tx`delete from appointments where patient_id = ${asha} and starts_at > now()`;
  const at = fromIst(day(n), "12:30");
  const [next] = await tx`insert into appointments ${tx({ reference: bookingReference(), patient_id: asha, doctor_id: DEMO.doctor1, treatment_id: consult.id, starts_at: at, ends_at: new Date(at.getTime() + 18e5), status: "confirmed", source: "website", consent_at: new Date() })} returning id, reference`;
  await tx`insert into appointment_events (appointment_id, event, actor) values (${next.id}, 'booked and confirmed', 'Demo data')`;

  // ── Fictional clinical record ──
  await tx`insert into medical_histories ${tx([{ patient_id: asha, source: "patient", conditions: "None (fictional)", allergies: "Penicillin (fictional)", medications: "None (fictional)", previous_procedures: "Filling, upper right, some years ago (fictional)", dental_history: "Lower left tooth hurts with cold drinks (fictional)", tobacco: "No", reviewed_by: DEMO.dentist, reviewed_at: fromIst(day(-20), "10:30"), created_at: fromIst(day(-21), "18:00") }])}`;
  await tx`insert into visits ${tx([
    { patient_id: asha, doctor_id: DEMO.doctor2, visit_date: day(-20), chief_complaint: "Pain with cold, lower left (fictional)", examination: "Sample text entered for demonstration.", diagnosis: "Sample diagnosis for demonstration", recommendations: "Sample: options discussed, patient to consider", procedure_done: "Examination", follow_up_on: day(-6), status: "approved", approved_by: DEMO.dentist, approved_at: fromIst(day(-20), "11:00"), approved_name: "Demo Dentist", shared_with_patient: true, created_by: DEMO.dentist, created_at: fromIst(day(-20), "10:45") },
    { patient_id: asha, doctor_id: DEMO.doctor2, visit_date: day(-6), chief_complaint: "Review (fictional)", examination: "Sample text entered for demonstration.", diagnosis: "Sample diagnosis for demonstration", recommendations: "Sample: return in two weeks", procedure_done: "Sample procedure, first stage", follow_up_on: day(8), status: "approved", approved_by: DEMO.dentist, approved_at: fromIst(day(-6), "17:30"), approved_name: "Demo Dentist", shared_with_patient: true, created_by: DEMO.dentist, created_at: fromIst(day(-6), "17:10") },
    { patient_id: patients[5].id, doctor_id: DEMO.doctor2, visit_date: day(-2), chief_complaint: "Draft note for demonstration", examination: "", diagnosis: "", recommendations: "", procedure_done: "", follow_up_on: null, status: "draft", approved_by: null, approved_at: null, approved_name: null, shared_with_patient: false, created_by: DEMO.dentist, created_at: fromIst(day(-2), "12:10") },
  ])}`;
  const tr = (tooth: number, condition: string, status: string, procedure: string | null, surfaces: string[], ago: number) => ({ patient_id: asha, tooth, condition, status, procedure, surfaces, note: "Fictional entry", recorded_by: DEMO.dentist, recorded_name: "Demo Dentist", created_at: fromIst(day(-ago), "11:00") });
  await tx`insert into tooth_records ${tx([tr(36, "caries", "in_progress", "Root canal treatment", ["O", "M"], 20), tr(16, "filled", "completed", "Filling", ["O"], 20), tr(46, "missing", "observed", null, [], 20), tr(21, "fracture", "planned", "Restoration", ["I"], 6), tr(38, "impacted", "observed", null, [], 6)])}`;
  await tx`insert into treatment_plans ${tx([{ patient_id: asha, doctor_id: DEMO.doctor2, title: "Sample plan: lower left molar", details: "A fictional plan that shows how options and costs appear to a patient.", items: tx.json([{ description: "Root canal treatment", tooth: "36", cost: 450000 }, { description: "Crown", tooth: "36", cost: 600000 }]), status: "approved", approved_by: DEMO.dentist, approved_at: fromIst(day(-6), "17:30") }])}`;
  const rx = [{ medicine: "SAMPLE MEDICINE A (not a real medicine)", dose: "Sample dose", frequency: "Sample frequency", duration: "Sample duration", instructions: "Demonstration only. Do not take." }];
  await tx`insert into prescriptions ${tx([
    { rx_no: `RX-${fy(day(0))}-0001`, patient_id: asha, doctor_id: DEMO.doctor2, rx_date: day(-20), clinical_notes: "Demonstration", items: tx.json(rx), advice: "Sample advice", follow_up_on: day(-6), status: "approved", approved_by: DEMO.dentist, approved_at: fromIst(day(-20), "11:05"), approved_name: "Demo Dentist", registration_snapshot: "DEMO-0000", created_by: DEMO.dentist },
    { rx_no: `RX-${fy(day(0))}-0002`, patient_id: asha, doctor_id: DEMO.doctor2, rx_date: day(-6), clinical_notes: "Demonstration", items: tx.json(rx), advice: "Sample advice", follow_up_on: day(8), status: "draft", approved_by: null, approved_at: null, approved_name: null, registration_snapshot: null, created_by: DEMO.dentist },
  ])}`;
  await tx`insert into consents ${tx([{ patient_id: asha, kind: "procedure", subject: "Root canal treatment, tooth 36 (fictional)", explained: "Sample record of the options, risks and alternatives explained.", signed_name: patients[0].name, method: "paper", recorded_by: DEMO.dentist, obtained_at: fromIst(day(-6), "17:00") }])}`;

  // ── Stock, equipment, compliance, messages ──
  const [sup] = await tx`insert into suppliers (name, contact_person, phone, notes) values ('Sample Dental Supplies (fictional)', 'Sample Contact', '+919000000099', 'Fictional supplier') returning id`;
  const stock: [string, string, string, number, number, number][] = [["Nitrile gloves, medium", "consumable", "box", 5, 12, 400], ["Face masks", "consumable", "box", 5, 3, 500], ["Local anaesthetic cartridge", "medicine", "piece", 50, 140, 45], ["Endodontic files, assorted", "instrument", "pack", 4, 6, 300], ["Gutta-percha points", "consumable", "pack", 3, 2, 200], ["Composite, A2", "consumable", "syringe", 3, 5, 25], ["Implant fixture, 4.2 × 10 mm", "implant", "piece", 2, 4, 700], ["Sterilisation pouches", "consumable", "pack", 4, 9, 600], ["Diagnostic mirror", "instrument", "piece", 10, 24, 0], ["Impression material", "consumable", "tub", 2, 1, 60]];
  for (const [i, s] of stock.entries()) {
    const [it] = await tx`insert into inventory_items (name, sku, category, unit, reorder_level, location, supplier_id) values (${s[0]}, ${`SKU-${String(i + 1).padStart(3, "0")}`}, ${s[1]}, ${s[2]}, ${s[3]}, ${`Shelf ${1 + (i % 4)}`}, ${sup.id}) returning id`;
    await tx`insert into purchases (supplier_id, item_id, purchase_date, bill_no, batch_no, expiry_date, quantity, unit_cost) values (${sup.id}, ${it.id}, ${day(-40)}, ${`B-${100 + i}`}, ${`LOT${2600 + i}`}, ${s[5] ? day(s[5]) : null}, ${s[4] + 2}, ${10000 + i * 2500})`;
    await tx`insert into stock_movements (batch_id, kind, quantity, note, recorded_by) select id, 'usage', -2, 'Sample usage', 'Demo data' from inventory_batches where item_id = ${it.id}`;
  }
  const eq = await tx`insert into equipment ${tx([
    { name: "Dental chair 1 (sample)", serial_no: "DEMO-CH-1", purchased_on: day(-900), service_interval_days: 180, next_service_on: day(9), status: "in_use" },
    { name: "Autoclave (sample)", serial_no: "DEMO-AC-1", purchased_on: day(-700), service_interval_days: 90, next_service_on: day(-3), status: "in_use" },
    { name: "X-ray unit (sample)", serial_no: "DEMO-XR-1", purchased_on: day(-500), service_interval_days: 365, next_service_on: day(140), status: "in_use" },
  ])} returning id`;
  await tx`insert into maintenance_logs (equipment_id, done_on, description, vendor, cost) values (${eq[2].id}, ${day(-60)}, 'Sample annual service', 'Fictional vendor', 350000)`;
  await tx`insert into compliance_documents ${tx([
    { title: "Sample clinic registration", category: "clinic_registration", number: "DEMO-REG-000", issuer: "Demonstration only", issued_on: day(-300), expires_on: day(45), notes: "Fictional. Replace with the real certificate." },
    { title: "Sample biomedical waste authorisation", category: "biomedical_waste", number: "DEMO-BMW-000", issuer: "Demonstration only", issued_on: day(-400), expires_on: day(-5), notes: "Fictional. Shows how an expired document looks." },
    { title: "Sample X-ray safety approval", category: "radiation_safety", number: "DEMO-XR-000", issuer: "Demonstration only", issued_on: day(-100), expires_on: day(600), notes: "Fictional." },
  ])}`;
  await tx`insert into employees ${tx([{ name: "Sample Assistant (fictional)", position: "Dental assistant", qualification: "Sample", joined_on: day(-400) }, { name: "Sample Receptionist (fictional)", position: "Reception", qualification: "Sample", joined_on: day(-200) }])}`;
  await tx`insert into waste_logs ${tx([1, 2, 3, 4].map((i) => ({ logged_on: day(-i * 2), category: (["yellow", "red", "white", "blue"] as const)[i - 1], weight_grams: 200 + i * 130, barcode: `DEMO-${i}`, handed_to: "Sample facility (fictional)" })))}`;
  await tx`insert into messages ${tx([
    { reference: "MSG-DEMO1", kind: "enquiry", name: "Sample Visitor", phone: "+919000000050", email: null, rating: null, body: "Is there parking near the clinic? (fictional)", created_at: fromIst(day(-1), "11:00") },
    { reference: "MSG-DEMO2", kind: "feedback", name: "Sample Patient", phone: null, email: null, rating: 4, body: "The estimate was explained clearly. (fictional)", created_at: fromIst(day(-3), "16:00") },
  ])}`;
  await tx`insert into privacy_requests (patient_id, kind, details) values (${asha}, 'access', 'Sample request (fictional)')`;
  await tx`insert into notifications (patient_id, appointment_id, channel, template, locale, recipient, body, status, created_at)
    select p.id, a.id, 'whatsapp', 'booking_confirmed', 'en', p.phone, 'Smile Plus Dental Clinic: your appointment ' || a.reference || ' is confirmed. (demonstration)', 'simulated', a.created_at
    from appointments a join patients p on p.id = a.patient_id where a.status in ('confirmed','completed') order by a.created_at desc limit 40`;
  await tx`insert into audit_logs (actor_name, actor_role, action, entity) values ('System', 'system', 'demo data reset', 'database')`;
}
