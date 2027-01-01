# Smile Plus Dental Clinic & Implant Center

Public website, online booking, patient portal and clinic management system, in English, Gujarati and Hindi.
Designed & Developed by Webnora.

| Document | For |
| --- | --- |
| [docs/DEMO_ACCESS.md](docs/DEMO_ACCESS.md) | Showing the system to the clinic |
| [docs/CLINIC_APPROVALS.md](docs/CLINIC_APPROVALS.md) | What the clinic must supply or confirm before going live |
| [COMPLIANCE.md](COMPLIANCE.md) | Healthcare and privacy rules: what applies, what is built, what needs legal advice |
| [docs/SECURITY.md](docs/SECURITY.md) | Security controls and the go-live checklist |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hosting, moving from presentation to live, backups |
| [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) | What was tested, and what was not |
| [docs/CHECKLIST.md](docs/CHECKLIST.md) | Brief, section by section |

## Run it locally

Needs Node 22+ and PostgreSQL 15+.

```bash
npm install
cp .env.example .env.local      # set DATABASE_URL and APP_SECRET
npm run db:migrate
npm run db:seed-demo
npm run dev
```

Open http://localhost:3000, and http://localhost:3000/demo for the presentation guide.

## How it is put together

- **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion.** Public pages are server-rendered; forms use server actions.
- **PostgreSQL** through `postgres.js`, with plain SQL migrations in `db/migrations`. The database itself stops double booking (an exclusion constraint), not just the interface.
- **Zod** validates every input on the server. **React Hook Form** runs the booking form.
- Money is stored in whole paise. Times are stored in UTC and shown in Asia/Kolkata.
- **PDFs** are produced on the server with embedded Gujarati and Hindi fonts.

```
db/migrations        database schema
scripts              migrate, seed the demonstration, first live setup, create staff
src/config/clinic.ts clinic facts, each with its source and status
src/content          treatment pages and legal pages, three languages
src/i18n             interface text, three languages
src/lib              booking, billing, notifications, permissions, files, PDFs
src/actions          server actions (every one checks the session and the role)
src/app/(site)       public website and patient portal
src/app/(staff)      clinic dashboard and presentation guide
tests                unit, database and browser tests
```

Hours, prices, treatments, dentists, questions, articles, photographs, phone, email and booking rules are edited in the dashboard, not in code. `src/config/clinic.ts` holds the starting values.

## Two modes, never mixed

`APP_MODE=demo` shows fictional people, simulates every message and payment, and offers one-click entry to the dashboards. `APP_MODE=production` has none of that. Each database is permanently stamped with its mode, and the server refuses to start if the two disagree.

## Tests

```bash
npm run typecheck && npm run lint && npm run test:unit
```

The database and browser tests need two spare databases. Create `.env.test.local` with `APP_MODE=demo`, `APP_SECRET`, `CRON_SECRET`, `SITE_URL=http://localhost:3100`, `DATABASE_URL` (demonstration tests) and `PROD_TEST_DATABASE_URL` (live-mode tests). **Both databases are wiped.** The first must be named `smile_test`; the second must be on this computer with `test` in its name. The tests refuse anything else.

```bash
npm run test:integration
```

```bash
npx next build && npm run test:e2e
```
