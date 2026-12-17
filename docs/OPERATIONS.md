# Operations

## Backups & restore
- Use your MongoDB host’s automated daily backups and point-in-time recovery. Retain at least 7 days.
- Manual backup command `mongodump --uri "$DATABASE_URL" --archive="hp-$(date +%F).archive" --gzip`.
- Restore to a fresh replica set with `mongorestore --uri "$RESTORE_CLUSTER_URL" --archive=hp-YYYY-MM-DD.archive --gzip`, where the URL points to the target cluster. Use the restored database name in the app URL and smoke-test login, a booking page, and an uploaded asset.
- Test a restore before launch and quarterly. The backup includes uploaded photos and driver documents.

## Importing an existing PostgreSQL installation

1. Back up PostgreSQL and pause writers, including the application and outbox scheduler. Use a source with all seven legacy migrations applied, or restore that backup into an isolated PostgreSQL instance. The historical SQL is in `prisma/legacy-postgresql`.
2. Point `DATABASE_URL` at a fresh MongoDB database and run `npm run db:push`. With `psql` installed, set `POSTGRES_SOURCE_URL` to the PostgreSQL connection string and run `npm run db:import`. The source is read in a single read-only snapshot. An interrupted import can leave a partial target. Use a fresh database if you retry.
3. Verify the imported records and uploaded assets. Keep the original `MFA_ENCRYPTION_KEY` to read stored MFA secrets. Set the application’s `DATABASE_URL` to the verified MongoDB database, deploy, then resume traffic and the outbox scheduler.

## Routine
- Outbox health: failed jobs raise an admin notification after 5 attempts; inspect `outbox_events` where `{ status: { $ne: "DONE" } }`.
- Sessions auto-expire after 12 h; expired rows are purged by `purgeExpiredSessions()` (wire it to a cron if volume grows).
- Locked-out staff: wait 15 min, or an Owner can reset by re-running `admin:create` for that email (resets lock + password).
- Everything sensitive writes `audit_logs` (who/what/when) — visible at Admin → Audit log.

## Rolling back a bad release
For a MongoDB-backed release, redeploy a build compatible with the current MongoDB schema. To roll back the database cutover, restore the old application build and PostgreSQL connection. Reconcile writes accepted in MongoDB after the cutover before reopening the old application.

## Money records
Payments/expenses are never deleted — voided with a reason. Receipt, invoice and booking numbers come from atomic database counters and are never reused.
