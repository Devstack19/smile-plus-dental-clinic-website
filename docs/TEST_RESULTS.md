# Test results

Run on 1 January 2027 against the production build, on two local databases: one demonstration, one live-mode.

| Check | Result |
| --- | --- |
| Type check, lint, production build | Pass |
| Unit tests | 10 of 10 |
| Database tests, including simultaneous bookings | 7 of 7 |
| Browser tests (Chromium) | 30 of 30 |

## What the browser tests cover

- **Booking:** the whole journey, pending then confirmed, move, cancel, PDF. Two people racing for one time. Validation and consent. Gujarati and Hindi on a phone.
- **Sync:** a booking appears in reception at once; staff settings and closures change what patients can book.
- **Access:** no data without signing in, role limits, patients limited to their own documents even with a valid link, cross-site requests refused, script in input shown as text.
- **Clinical:** tooth chart, notes, plans, prescription versions, encrypted files, consent.
- **Money and stock:** estimate, discount reason, invoice, part payment, balance, receipt, reversal; stock never below zero.
- **Portal:** history, plans, privacy request, simulated payment.
- **Live mode:** no demonstration entry, lockout, two-step sign-in, portal invitation.
- **Every public page in three languages:** loads, no sideways scrolling on a phone, own title, no WCAG 2.2 A or AA violation found by axe.
- **Every staff and portal screen:** the same checks on phone and desktop.
- **Links:** every internal link resolves. Error pages work. Demonstration reset works.

## Found and fixed during testing

- Retrying a booking after a dropped connection could show an error although it had been saved.
- A page left open during a demonstration reset said "no free days".
- Cached content could be shared between two databases served from one build.
- Compliance page too wide on phones, and unlabelled controls.

- On Supabase's shared connection server, pages with many queries waited forever. Found on the first online deployment.

## On the online preview

Checked in Chromium after the fix: booking, reception confirming it, administrator, dentist and patient screens, both PDF types, the Gujarati home page on a phone size, and the reset. No server errors.

## Not tested

- **Real WhatsApp, SMS, email and Razorpay.** No accounts were available.
- **The Google map frame.** The test network blocks Google, so it is an empty box in the screenshots. Check it on the preview. The directions links are tested.
- Safari, Firefox and real phones.
- Accessibility with a screen reader or by disabled users. Automated checks find only part of the problems.
- Load, penetration testing, restore from backup on the real host.
- Lighthouse or Core Web Vitals on the real host.
- Gujarati and Hindi by a fluent clinical reader.

Screenshots are in [screenshots](screenshots).
