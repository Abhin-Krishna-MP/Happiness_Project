# HTTP API (public + internal)

| Route | Method | Auth | Notes |
|---|---|---|---|
| `/api/enquiries` | POST | public, rate-limited | Zod-validated discriminated union (`TOUR`/`VEHICLE`/`EVENT`/`ITINERARY`), `idempotencyKey` required, honeypot `website` must be empty. Returns `{ ref }`. Creates an **enquiry only** (not a booking). |
| `/api/estimate` | POST | public, rate-limited | Indicative estimate from configured rules; returns line items; never a quotation. |
| `/api/assistant` | POST | public, rate-limited | `{ message }` (≤300 chars) → `{ text, links, suggestions }`. Read-only. |
| `/api/cron/outbox` | GET | `Authorization: Bearer $CRON_SECRET` | Processes pending email jobs (retry/backoff, `SKIP LOCKED`). |
| `/admin/documents/{quotation\|invoice\|receipt\|duty-slip}/{id}` | GET | session + permission | PDF. Drivers: only their own duty slip. Audited. |
| `/admin/finance-export?m=YYYY-MM` | GET | `finance.read` | CSV. Audited. |
Admin mutations are Next.js server actions (not a public API).
| `/media/{id}` | GET | public for website photos; session + `drivers.documents` for documents | Served with `nosniff` and a sandbox CSP. |
