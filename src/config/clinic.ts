/**
 * Central clinic configuration. Values here are the defaults; the editable ones can be overridden by an administrator
 * in Settings → Clinic profile, which stores them in the database.
 *
 * `verification` records where each public fact came from. Anything "needs_approval" is listed for the clinic on
 * /admin/compliance and in docs/CLINIC_APPROVALS.md, and is not stated as fact on the public site.
 */
export const clinic = {
  name: "Smile Plus Dental Clinic & Implant Center",
  shortName: "Smile Plus",
  doctor: { name: "Dr. Ronak D. Dewani", title: "Dental Surgeon", qualification: "BDS" },
  phone: "+919724976002",
  whatsapp: "919724976002",
  email: "",
  address: {
    line1: "1st Floor, Raheman Plaza, Bhalej Road",
    line2: "Memon Colony, Ismaile Nagar, Gamdi",
    city: "Anand", state: "Gujarat", postalCode: "388001", country: "IN",
  },
  plusCode: "HXC8+WG Anand",
  geo: { lat: 22.572374, lng: 72.9662822 },
  google: {
    placeId: "ChIJf6QfUpROXjkRn_aLh2ss7EI",
    cid: "4822278141354178207",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Smile+Plus+Dental+Clinic+Anand&query_place_id=ChIJf6QfUpROXjkRn_aLh2ss7EI",
    directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=Smile+Plus+Dental+Clinic+and+Implant+Center+Anand&destination_place_id=ChIJf6QfUpROXjkRn_aLh2ss7EI",
    reviewsUrl: "https://search.google.com/local/reviews?placeid=ChIJf6QfUpROXjkRn_aLh2ss7EI",
  },
  grievanceOfficer: "",
  /** Google Business Profile hours, read 1 January 2027. Weekday 0 is Sunday. */
  hours: [
    { weekday: 0, opens: "09:00", closes: "12:00" },
    ...[1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opens: "09:00", closes: "19:30" })),
  ],
} as const;

export const bookingDefaults = {
  autoConfirm: false,
  slotMinutes: 30,
  minNoticeMinutes: 60,
  maxAdvanceDays: 60,
  changeNoticeHours: 4,
  maxActivePerPhone: 3,
};

export type Verification = { item: string; value: string; status: "verified" | "needs_approval" | "conflict"; source: string; action?: string };
export const verification: Verification[] = [
  { item: "Clinic name", value: "Smile Plus Dental Clinic and Implant Center", status: "verified", source: "Google Business Profile, Zospital, Kivi Health (1 Jan 2027)" },
  { item: "Phone", value: "+91 97249 76002", status: "verified", source: "Google Business Profile, Kivi Health", action: "Zospital lists a different number (+91 90768 99676). Ask Zospital to correct it if it is not yours." },
  { item: "Address", value: "1st floor, Raheman Plaza, Bhalej Rd, beside Shabina Shopping Center, opposite Al Shafa Complex, Anand 388001", status: "verified", source: "Google Business Profile, Zospital" },
  { item: "Opening hours", value: "Mon–Sat 9:00 AM–7:30 PM, Sun 9:00 AM–12:00 PM", status: "conflict", source: "Google and Zospital agree. Lybrate says 9–1 and 4–7:30, Mon–Sat. Kivi Health says 9–2 and 4–8.", action: "Confirm whether the clinic closes in the afternoon. Bookings currently follow the Google hours." },
  { item: "Qualification", value: "BDS, M.A. Rangoonwala College of Dental Sciences & Research Centre, 2009", status: "needs_approval", source: "Kivi Health profile (self-declared)", action: "Supply the degree certificate. College and year are not shown publicly until confirmed." },
  { item: "Professional registration", value: "Not established", status: "needs_approval", source: "Kivi Health shows “M123”, which looks like a placeholder", action: "Supply the Gujarat State Dental Council certificate. The number must appear on prescriptions and receipts." },
  { item: "Implant prosthodontics training", value: "Certificate of attendance, Complete Implant Prosthodontics, May 2023", status: "needs_approval", source: "Project brief. The certificate image itself was not among the files received.", action: "Supply the photograph. It is described as attendance, never as a degree or specialisation." },
  { item: "Google rating", value: "5.0 from 228 reviews", status: "verified", source: "Google Maps, 1 Jan 2027", action: "Changes constantly. The site links to Google instead of printing a number that will go stale." },
  { item: "Root canal treatment, dental implants", value: "Offered", status: "verified", source: "Google Business Profile name" },
  { item: "Cosmetic dentistry", value: "Listed in the brief", status: "needs_approval", source: "Project brief only", action: "Confirm which procedures are offered. The page is general and makes no claim about specific procedures." },
  { item: "Cleaning, fillings, extraction, wisdom teeth", value: "Mentioned by Google reviewers", status: "needs_approval", source: "Google review topics", action: "Pages are drafted but unpublished. Publish them in Treatments once confirmed." },
  { item: "Crowns, dentures, whitening, gum treatment, aligners, children’s dentistry, general dentistry", value: "No public source found", status: "needs_approval", source: "None", action: "Pages are drafted but unpublished." },
  { item: "Clinical establishment registration", value: "Not found", status: "needs_approval", source: "No public record located", action: "Supply the certificate, or apply by 30 April 2027 (Notification GHY/25/2026)." },
  { item: "Treatment charges", value: "Not published", status: "needs_approval", source: "Lybrate lists a ₹100 consultation, unconfirmed", action: "Enter prices in Treatments and tick “show price”." },
  { item: "Existing website", value: "drronak88.github.io returns 404", status: "conflict", source: "Linked from the Google Business Profile", action: "Replace this dead link on Google with the new website address." },
  { item: "Clinic interior photographs", value: "Not received", status: "needs_approval", source: "The two files received are the cut-out logo and the cut-out tooth sculpture", action: "Upload photographs in Website → Gallery. Nothing on the site is presented as a photo of the clinic until then." },
];
