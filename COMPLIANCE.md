# Healthcare and privacy compliance

Research date: 1 January 2027. This is a working document for the clinic and its adviser. **It is not legal advice, and this software is not certified or approved by any authority.** Installing it does not make the clinic compliant.

How to read the status column:

- **Verified**: read in an official document or official notice.
- **Reported**: taken from a secondary source. Check the original before relying on it.
- **Legal check**: unclear, or depends on the clinic's facts.

## Most urgent

| What | Date | Status |
| --- | --- | --- |
| Apply for registration under the Gujarat Clinical Establishments Act | **30 April 2027** (Notification GHY/25/2026/GOI/132010/13/A, 30 October 2026). No registration was found in public sources, so confirm whether the clinic already has one. | Verified |
| Provisional registration, where standards are notified | Not beyond 31 October 2027, same notification | Verified |
| Main duties under the Digital Personal Data Protection Rules, 2025 | About 13 May 2027, 18 months after notification | Verified, exact day is a legal check |

## 1. Obligations and what the software does

### Gujarat Clinical Establishments Act 2021, Rules 2022, Amendment Rules 2024

| Obligation | Status | In the software | The clinic must |
| --- | --- | --- | --- |
| Register the establishment. "Dental clinic" is defined in the 2024 amendment. | Verified | Compliance documents with number, issuer, expiry and reminders | Apply, then upload the certificate |
| Display the registration certificate (rule 14) | Verified | Shown on *Registrations and disclosures* only after staff mark it verified and public | Also display it in the clinic |
| Display rates, per Annexure 10 | Verified | Price range per treatment, shown only when the clinic publishes it | Supply prices, check the Annexure format |
| Keep employee and equipment records electronically, with half-yearly change reports | Verified | Staff, equipment and maintenance registers with export | Keep them current and file the reports |
| Maintain clinical records and give patients their case record | Verified | Patient record, PDF documents, full export, patient portal | Hand over on request |
| Keep outpatient records electronically for at least 2 years (rule 15(3)); medico-legal records until the case ends | Verified | Erasure is blocked for 3 years, the longer of this and the dental ethics period | Put a manual hold on medico-legal records |
| Dental clinic standards: consulting room of at least 100 sq ft, qualified dental surgeon, steriliser, X-ray by a radiographer or dentist, and others | Verified | Not a software matter | Check the premises against the full list |
| Supporting papers: GPCB biomedical waste, AERB for X-ray, fire NOC | Verified as asked for on the form | Document types with expiry reminders | Obtain those that apply |

Sources: [Acts](https://clinicalestablishment.gipl.in/Home/Acts) and [Notifications](https://clinicalestablishment.gipl.in/Home/Notifications). `healthestablishment.gipl.in/Home/Rules` returned a server error on the research date, and the full original text of the 2022 Rules was not read. Amendments made in 2025 and March 2026 allow the government to set dates by notification, so check for newer ones.

### Consent

| Obligation | Status | In the software | The clinic must |
| --- | --- | --- | --- |
| Written informed consent before any procedure (Notification GHY/34/2024, 23 December 2024) | Verified | Consent records: what, who, when, how given, scanned copy | Use its own approved forms and take the signature |
| Audio-video recording of consent for scheduled procedures. The list is broad and includes names ending in "-ectomy". | **Legal check** | Not built. The system does not record video. | Ask whether any procedure done here is covered |
| Copies of records to patients at no extra charge | Verified | Free downloads in the portal | Do not charge |

### Dental professional ethics

Revised Dentists (Code of Ethics) Regulations, 2014. The National Dental Commission Act, 2023 came into force on 19 March 2026 and replaced the Dental Council of India. **Whether the 2014 regulations continue unchanged is a legal check.** The system follows them meanwhile.

| Rule | In the software |
| --- | --- |
| Websites may state facts, including fees (8.2.9) | No superlatives, guarantees or testimonials |
| No specialist claim without a recognised degree (8.3.3) | "Dental Surgeon, BDS". Implant training is described as attendance at a course. |
| Registration number on prescriptions, certificates and receipts (3.4.1) | Printed once verified. A live prescription cannot be approved without it. |
| Keep records for 3 years (3.3.1), supply within 72 hours of a request (3.3.2) | Erasure block, and one-click patient export |
| No photograph of the dentist on signs or letterheads (8.3.1) | None used |
| Announce fees beforehand | Estimates and published ranges |

### Biomedical waste

Biomedical Waste Management Rules, 2016 apply to clinics that generate such waste. Authorisation, bar-coding and annual returns depend on the clinic's facts: **legal check**. The system stores the agreement, the authorisation and expiry dates. It does not file returns.

### Personal data

| Rule | Status | In the software |
| --- | --- | --- |
| SPDI Rules, 2011: health data is sensitive, needs consent, a policy and a grievance contact | Legal check | Recorded consent, privacy policy, grievance contact field (**empty until supplied**) |
| DPDP Act, 2023 and Rules, 2025: notice, purpose, rights of access, correction, erasure, nomination and withdrawal | Verified, main duties from about May 2027 | Notice at booking, separate WhatsApp consent, requests in the portal with a staff work list |
| Breach notification | Same | Audit log helps an investigation. Notifying people and the Board is a manual process the clinic must write. |
| Children's data needs a parent's verifiable consent, with healthcare exemptions | **Legal check** | Consent records hold who signed and their relation to the patient. Identity and parenthood are not verified. |
| Agreements with hosting, messaging and payment companies | Legal check | Not a software matter |

### Messages and payments

- SMS in India needs a registered sender and approved templates (DLT). WhatsApp needs approved templates and opt-in. Both are built for, neither is set up.
- Messages contain the reference, date and a link, never a treatment or diagnosis.
- **GST:** no tax is added. Whether any service is taxable, such as purely cosmetic work, is for the accountant.

## 2. Recommended, not stated here as law

Two-step sign-in for administrators, private expiring document links, encryption of stored files, an audit log that cannot be edited, database backups, quarterly access review, and a clinician's approval of every health article.

## 3. Statements we deliberately do not make

- That a website is legally compulsory for a dental clinic. **No official notification saying so was found.**
- That the software is government certified or "fully compliant".
- That any treatment is painless, guaranteed or permanent.

## 4. Before publication

- [ ] Registration status confirmed, application filed or certificate uploaded
- [ ] Dentist's registration number and degree seen and entered
- [ ] Consent forms approved, video consent question answered
- [ ] Privacy policy, terms and patient rights reviewed by a lawyer, **in all three languages**
- [ ] Medical pages reviewed by the dentist, **in all three languages**
- [ ] Grievance contact named
- [ ] Prices confirmed and published in the required format
- [ ] Status of the 2014 ethics regulations confirmed
- [ ] Breach procedure written, and supplier agreements signed
