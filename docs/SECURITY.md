# Security

## What is built

| Area | Control |
| --- | --- |
| Passwords | scrypt with a salt each. Lockout after repeated failures. Same message for a wrong name and a wrong password. |
| Two-step sign-in | Authenticator app (TOTP), for any staff account. A used code cannot be used again. |
| Sessions | Random token in an HttpOnly, SameSite cookie, Secure over HTTPS. Only its hash is stored. Staff sign out after 60 idle minutes, patients after 30, everyone after 12 hours. |
| Roles | Administrator, dentist, receptionist, patient. Checked on the server for every page, action, export and file. |
| Clinical separation | Reception cannot open clinical records. Administrators can read but not write them. Writing needs a dentist account linked to an active dentist. |
| Patient isolation | Every portal query is limited to the signed-in patient. Document links also check who is signed in. |
| Files | Encrypted with AES-256-GCM before storage. Type checked by content, not name. Links expire. Nothing is in public storage. |
| Double booking | Prevented by a database constraint and a lock, tested with simultaneous bookings. |
| Records | Approved notes and prescriptions cannot be edited, only followed by a new version. The audit log is append-only. Both are enforced in the database. |
| Input | Zod on the server, bound SQL parameters, output escaped by React. |
| Browser | Nonce-based Content Security Policy, HSTS, no framing, no sniffing. Server actions refuse other origins. |
| Limits | Sign-in, booking, look-ups, messages and codes are rate limited. |
| Browser storage | No patient data in localStorage or sessionStorage. |
| Messages | No clinical content. Provider webhooks are signature-checked. |
| Demonstration | Separate database, stamped. A live server refuses a demonstration database, and the reverse. |

## Go-live checklist

- [ ] New `APP_SECRET` and `CRON_SECRET`, never reused from the demonstration. Store a copy of `APP_SECRET` away from the database: **without it, stored files cannot be opened.**
- [ ] `APP_MODE=production` with a new, empty database
- [ ] HTTPS only, and `SITE_URL` set to the real address
- [ ] On your own server, the proxy must overwrite `X-Real-IP`. Otherwise a visitor can dodge the rate limits.
- [ ] One account per person. Two-step sign-in on for every administrator and dentist.
- [ ] Database encrypted at rest, reachable only by the application, backups on, **one restore rehearsed**
- [ ] Payment and message keys entered in the host's settings, never in the code
- [ ] Independent penetration test before real patient data
- [ ] Breach procedure and contacts written down
- [ ] Access reviewed every quarter, leavers disabled the same day

## Known limits

- Patient records other than files and sign-in secrets rely on the database host's encryption at rest. They are not encrypted field by field.
- Two-step sign-in is optional, not forced.
- Uploaded files are not virus-scanned.
- Retention is enforced as a block on early erasure. Nothing is deleted automatically.
- No outside party has reviewed the code.
