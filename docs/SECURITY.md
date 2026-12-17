# Security model (what is and isn't claimed)

Not independently audited. No certification is claimed.

- **Auth:** argon2id passwords (m=19456, t=2, p=1); 12-char minimum with mixed classes; opaque 256-bit session tokens stored only as SHA-256 hashes; HttpOnly + SameSite=Strict + Secure(prod) cookie; 12 h expiry; 5 failed logins lock the account 15 min (persisted); constant-ish timing for unknown users; optional TOTP 2FA (seeds encrypted at rest with AES-256-GCM when `MFA_ENCRYPTION_KEY` is set); password change revokes other sessions.
- **Authorisation:** server-side on every admin page, server action, PDF and CSV route (`authorize` / `requirePermission`); denied attempts are audited. Middleware is only a first redirect. Search never returns data the role can't open.
- **Integrity at the database:** vehicle and driver no-overlap `EXCLUDE` constraints; CHECKs on money/quantities; unique idempotency keys; row lock on payments; optimistic concurrency on booking status.
- **Input:** Zod on every boundary; strict schemas; honeypot; rate limits (enquiries, estimator, assistant, login); CSV export neutralises formula injection.
- **Transport/headers:** CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy; `/admin`, `/driver`, `/api` are noindex and disallowed in robots.
- **Secrets:** server-only env vars; nothing secret in client bundles; no `NEXT_PUBLIC` secrets.
- **Known gaps:** in-memory rate limiter; uploads stored in the database and validated by magic bytes (3 MB cap, JPEG/PNG/WebP/PDF only, no SVG) but not virus-scanned; no CSRF token beyond SameSite=Strict + Next.js server-action origin checks; no WAF; no pen-test.
