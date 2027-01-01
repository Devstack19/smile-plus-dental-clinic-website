# Deployment

## Presentation preview

Vercel for the application, Supabase (Mumbai) for the database.

1. Create a **new** Supabase project in `ap-south-1`. Copy the *transaction pooler* connection string.
2. Import the repository in Vercel and set:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | the pooler string |
| `APP_MODE` | `demo` |
| `APP_SECRET` | output of `openssl rand -base64 32` |
| `CRON_SECRET` | another one |
| `SITE_URL` | the Vercel address |
| `DEMO_ACCESS_CODE` | optional code for the dashboards |

The current preview is https://smile-plus-dental-clinic-azure.vercel.app.

- Vercel can deploy by itself after each push only if its GitHub app can see the repository. If the Vercel account is linked to a different GitHub account, install the Vercel app on the owner's account, or start each deployment by hand.
- Supabase has more than one pooler address (`aws-0-…`, `aws-1-…`). Copy it from the project's *Connect* panel. "Tenant or user not found" means the wrong one.
- Use a separate database login with rights on the `public` schema only, not `postgres`.
- The first build takes about 7 minutes, because it loads the fictional records from another continent. Later ones take about 1 minute.
- Supabase pauses a free project after a period without use. Restore it in the Supabase dashboard before a presentation.

3. Deploy. The build creates the tables and adds the fictional records. The preview asks search engines not to index it.

Vercel's Hobby plan is for non-commercial use. Use a paid plan for the clinic's live site.

## Going live

The demonstration is never converted. The live site is a second installation with its own database, so no fictional record can reach it.

1. Work through [CLINIC_APPROVALS.md](CLINIC_APPROVALS.md), [COMPLIANCE.md](../COMPLIANCE.md) and [SECURITY.md](SECURITY.md).
2. Create a new database and a new Vercel project with `APP_MODE=production` and new secrets. Deploy.
3. From a trusted computer, with the live variables set:

```bash
npm run db:bootstrap
```

```bash
npm run db:create-admin -- --email owner@clinic.example --name "Full Name"
```

4. Sign in at `/admin/login` and turn on two-step sign-in under *Account*.
5. Enter the verified registration number, hours, prices, photographs and certificates. Add staff under *Users*.
6. Point the domain at Vercel, update `SITE_URL`, deploy again, and replace the dead link on Google Business Profile.

## Reminders

`vercel.json` calls `/api/cron` once a day at 18:00 IST, which covers visits up to 20:00 the next day. An hourly call is better, because it also catches bookings made after 18:00. Use a paid Vercel plan, or any scheduler:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-DOMAIN/api/cron
```

## Messages and payments

All off until their variables are set, and always simulated in presentation mode. **None has been tried against the real provider yet.** Test each with the clinic's own accounts first.

- **WhatsApp:** `WHATSAPP_*`. Webhook `/api/webhooks/whatsapp`. Templates must be approved by Meta under the names shown in *Notifications*.
- **SMS:** `MSG91_*`. Needs DLT registration.
- **Email:** `RESEND_API_KEY`, `EMAIL_FROM` on a verified domain.
- **Razorpay:** `RAZORPAY_*` with test keys. Webhook `/api/webhooks/razorpay`. Live keys are refused until `RAZORPAY_LIVE_APPROVED=true`, which should follow the clinic's written approval.

## Backup and recovery

Turn on daily backups and point-in-time recovery at the database host. Also keep an independent weekly copy:

```bash
pg_dump --format=custom --no-owner "$DIRECT_DATABASE_URL" > smile-plus-$(date +%F).dump
```

Restore into an empty database:

```bash
pg_restore --no-owner --dbname "$NEW_DATABASE_URL" smile-plus-YYYY-MM-DD.dump
```

Files are inside the database, so one dump holds everything, still encrypted. It is useless without `APP_SECRET`. Keep dumps encrypted and off the web server.

## Own server

`npm ci && npm run db:migrate && npm run build && npm start` behind nginx or Caddy with HTTPS. The proxy must set `X-Real-IP` itself. `/api/health` returns 200 when the database answers.

## Updates

Migrations only add. Back up, deploy, and check `/api/health`. If the code must go back, redeploy the previous version in Vercel.
