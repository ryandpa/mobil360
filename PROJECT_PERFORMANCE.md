# Mobil360 — PERFORMANCE PLAYBOOK
Goal: fast public pages + responsive dashboard on Vercel.

## Targets (Initial)
- Public TTFB (typical): < 500–800ms
- API p95 duration: < 300–600ms for hot routes
- LCP (mobile): < 2.5s
- INP: < 200ms

---

## Current Improvements (Verified)
- SessionProvider moved to dashboard-only (public bundle reduced).
- Home uses ISR with DB-failure fallback.
- Prisma indexes added for hot queries.

---

## Production “Lemot” Investigation Checklist
1) Identify top slow serverless functions  
   (Vercel → Functions → Duration p95/p99)
2) Correlate slow functions to:
   - public page SSR / ISR
   - API routes (cars, sales, leads, upload)
3) For each slow route, document:
   **Hypothesis → Evidence (file path) → Fix**

---

## Common Root Causes (Next.js + Prisma + Vercel)
- Prisma N+1 queries or heavy `include`
- Missing DB indexes for frequent filters/search
- No caching for hot public reads
- Middleware running on every request with non-trivial logic
- `sharp` image processing heavy on CPU
- Too many Client Components / large JS bundles

---

## Required Instrumentation (P1 — Foundation)
- Add **requestId** to all API responses
- Add **server timing headers** for API duration
- Enable **Vercel Analytics**
- Enable **Vercel Speed Insights**
- Sample log API durations (no secrets, no PII)

---

## P1.1 — Execution Status
**Status:** DONE
### Evidence (Implemented)
- API headers: `x-request-id`, `server-timing` added via `lib/observability.ts` and applied across `app/api/**` (excluding NextAuth route).
- Vercel: `@vercel/analytics` + `@vercel/speed-insights` enabled in `app/layout.tsx`.

### Scope
- Enable Vercel Analytics & Speed Insights
- Add `x-request-id` header to API responses
- Add `server-timing` header (API duration)

### Implemented (Evidence)
- API header helper: `lib/observability.ts`
- API routes updated: `app/api/**`
- Vercel components wired: `app/layout.tsx`

### Non-Goals
- ❌ No performance optimization
- ❌ No caching changes
- ❌ No UX or product changes
- ❌ No DB schema changes

---

## Caching Strategy (For Later Phases)
- Hot public reads: ISR + server cache (TTL) where safe
- Never cache personalized/dashboard data
- Invalidate cache on write (tag-based or TTL)

---

## Performance Regression Checklist
- [ ] Vercel slow route list reviewed (weekly)
- [ ] p95 API durations tracked for hot routes
- [x] Server timing headers present on APIs
- [ ] Speed Insights metrics reviewed
- [ ] Middleware scope minimal and fast
- [ ] Image upload/processing protected & rate-limited
