# Go-live checklist

## 1. Database
- Provision a MongoDB 7.0+ replica set or MongoDB Atlas. The replica set enables transactions for enquiry submission, booking assignments, and payments.
- Set `DATABASE_URL` and run `npm run db:push` with a database user allowed to create collections, indexes, and validators. For a new installation, run `npm run db:seed` to load editable demo content and message templates. For an existing installation, [import the PostgreSQL data](OPERATIONS.md#importing-an-existing-postgresql-installation).
- Create the owner: `ADMIN_EMAIL=… ADMIN_NAME=… ADMIN_PASSWORD=… npm run admin:create` (no default password exists).

## 2. Environment (Vercel → Settings → Environment Variables; never commit secrets)
| Name | Purpose |
|---|---|
| `DATABASE_URL` | MongoDB connection string including the database name |
| `NEXT_PUBLIC_SITE_URL` | public https URL (canonical links, sitemap) — not secret |
| `CRON_SECRET` | long random string; Vercel sends it as `Authorization: Bearer …` to `/api/cron/outbox` |
| `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | email notifications (jobs wait harmlessly until set) |
| `MFA_ENCRYPTION_KEY` | **required in production** — random string ≥16 chars; encrypts 2FA secrets at rest (keep a safe copy: losing it locks 2FA users out) |
| `REQUIRE_DATABASE=1` | fail loudly instead of silently showing demo content |

## 3. Deploy on Vercel
Import the repo, framework Next.js, build `npm run build` (runs `prisma generate` via postinstall). `vercel.json` schedules the outbox once daily at midnight UTC (`0 0 * * *`) for Vercel Hobby compatibility (for faster delivery, upgrade to Pro and use `*/5 * * * *`, or call `/api/cron/outbox` from an external scheduler with the bearer secret).
Add the domain, force HTTPS (HSTS header is already set).

## 4. Before announcing
- [ ] Replace demo packages, prices, pricing rules, testimonials; remove "demo" labels only for figures you own.
- [ ] Add real street address (Settings), GST details if registered, write real Privacy/Terms with a lawyer.
- [ ] Replace Unsplash placeholder photos; keep credits for any you retain.
- [ ] Turn on 2FA for every Owner/Manager account (Admin → My account).
- [ ] Configure email provider and send a test enquiry; confirm both admin and customer emails arrive.
- [ ] Verify Google Maps embed on your domain.
- [ ] Replace the in-memory rate limiter with a shared store if running more than one instance.
- [ ] Set `MFA_ENCRYPTION_KEY`, then have each 2FA user turn 2FA off and on once so their secret is stored encrypted; run a dependency audit (`npm audit`) and an independent security review.
- [ ] Test on real phones (Android Chrome, iPhone Safari), including installing the admin PWA.
- [ ] Enable database backups and perform one test restore (see OPERATIONS.md).

## AWS later
Same app runs on AWS (Amplify Hosting, or a container on ECS/App Runner) with MongoDB Atlas or a MongoDB replica set and EventBridge calling `/api/cron/outbox` with the bearer secret. Keep `DATABASE_URL` in Secrets Manager. No code changes expected; this path was not tested.
