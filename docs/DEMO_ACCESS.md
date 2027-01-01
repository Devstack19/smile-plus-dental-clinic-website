# Presenting to the clinic

Open https://smile-plus-dental-clinic-azure.vercel.app/demo. Each role has one button and no password. Everything there is fictional, including the dentist "Dr. Demo Associate" and the registration number DEMO-0000.

## A ten-minute walk-through

1. **Home page** on a phone. Switch to ગુજરાતી, then हिन्दी.
2. **Book an appointment** with an invented name and a number such as 90000 00077. Keep the reference.
3. **`/demo` → Reception.** The request is already on the overview. Confirm it, then open *Notifications* to see the WhatsApp message marked **Simulated**.
4. **Find my appointment** on the website. It now says confirmed. Move it, and download the PDF.
5. **`/demo` → Dentist → Patients → Asha Sample.** Tooth chart, visit note, treatment plan, prescription. The PDF is marked DEMONSTRATION.
6. **`/demo` → Administrator.** Issue an invoice, take part payment, print the receipt. Then *Reports*, *Stock*, *Compliance*, *Audit log*.
7. **`/demo` → Patient.** Plans, bills, files, privacy requests.
8. **Reset** at the bottom of `/demo` puts everything back.

## Say clearly

- No message is sent and no money moves.
- Please do not type a real patient's details.
- Anyone with the link can use the preview. To limit the dashboards, set `DEMO_ACCESS_CODE`.
- The live site is a separate installation without the `/demo` page.
