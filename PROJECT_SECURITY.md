# Mobil360 — SECURITY STANDARD (Policy + Checklist)
Goal: prevent credential leakage, CSRF abuse, injection, and production misconfig.

## 1) Secrets & Env
- Never commit `.env` / secrets. `.env.example` is the only committed env template.
- Env vars validated at runtime (fail-fast). Deployment must match `.env.example`.
- Rotate secrets immediately if exposure is suspected.

## 2) Auth & Sessions
- Session via NextAuth (JWT in httpOnly cookie).
- Never store sensitive secrets in JWT payload (no passwords/tokens).
- Role checks enforced for protected dashboard + sensitive APIs.

## 3) Activation / Invites
- No plaintext passwords in code or API responses.
- Invite tokens must be: hashed in DB, TTL/expiry, single-use, invalid after accept.
- Rate-limit invite acceptance and password set actions.
- Log invite errors without leaking tokens.

## 4) CSRF
- Mandatory for ALL state-changing endpoints:
  - POST / PATCH / PUT / DELETE in `app/api/**/route.ts`
- Clients must send `x-csrf-token`.
- Missing/invalid token returns 403 consistently.

## 5) Rate Limiting
- Must be shared across instances (DB/Redis).
- Apply to: leads, signups, auth-related, invites, upload-image, any public write endpoints.
- Rate limit failures should return 429 and not leak internals.

## 6) Input Validation
- All API inputs validated (Zod).
- Sanitize user-generated output before rendering if it can contain HTML.

## 7) Security Headers / CSP
- CSP enforced in production, report-only in dev.
- HSTS in prod only (HTTPS).
- Keep allowlist minimal (Supabase + NextAuth + required domains only).

## 8) Security Regression Checklist (Before deploy)
- [x] No plaintext password return anywhere
- [x] CSRF enforced for all write APIs
- [x] Shared rate limit enabled on sensitive endpoints
- [x] Env validation + `.env` ignored + `.env.example` exists
- [x] CSP enabled (prod) + headers configured
- [ ] Invite tokens tested (expiry + single-use) in automated tests
