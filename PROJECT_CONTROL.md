# Mobil360 — PROJECT CONTROL (SSOT)
Status: ACTIVE
Owner: Founder (Human)
Executor: AI (Codex/Assistant)
Rule: This file is the single source of truth (SSOT). If it's not here, it doesn't exist.

## Golden Rules
- AI must read this file before any work.
- AI may execute only tasks listed in Task Board with [ ] TODO or [~] IN PROGRESS.
- Every completed task MUST: (1) update checkbox, (2) add changelog entry, (3) include verification steps.
- No scope creep. No refactor unless explicitly a task.

## Project Goal
Mobil360 = platform sales mobil: public sales profile + listing + lead capture + protected dashboard.  
Priorities: **Security → Performance → Reliability → Product UX → Docs/Ops**.

## Stack (Locked)
- Next.js App Router
- NextAuth (JWT session)
- Prisma ORM + SQL DB
- Supabase Storage (images)
- Tailwind CSS
- Vercel deploy  
Any stack change requires a task entry.

## Current Snapshot (from latest Codex report)
- Security baseline **DONE**:
  - Invite-based activation (no plaintext passwords)
  - CSRF enforced on all write APIs
  - Shared rate limiting (DB-backed, multi-instance safe)
  - CSP enabled (prod)
  - Env validation + `.env.example`
- CI added (GitHub Actions) + minimal tests passing
- Performance improvements applied:
  - SessionProvider moved to dashboard-only
  - ISR + DB-fallback on home
  - Prisma indexes added
- Live: **mobil360.web.id**
  - Still intermittent slowness → needs production profiling (P1)

## Task Board
Legend: [ ] TODO  [~] IN PROGRESS  [x] DONE  [!] BLOCKED

---

### P0 — Security (Must)
- [x] Replace plaintext password activation with one-time invite token + set-password flow
- [x] Enforce CSRF on ALL POST/PATCH/PUT/DELETE API routes + update clients to send x-csrf-token
- [x] Replace in-memory rate limiting with shared limiter (DB-backed)
- [x] Add env validation + fail-fast startup + .env.example + ensure .env ignored
- [x] Enable CSP safely (report-only dev, enforced prod) + HSTS only prod

---

### P1 — Performance (Now)
- [x] Add production-grade performance monitoring (Vercel Analytics/Speed Insights + server timings)
- [ ] Identify top slow routes (p95) in prod and optimize one-by-one (query + caching + indexes)
- [ ] Add caching strategy for hot public DB reads (ISR + server cache with TTL/tag)
- [ ] Reduce cold-start / heavy server work (sharp, middleware, auth checks)
- [ ] Add bundle analysis + reduce client JS further where possible

---

### P2 — Reliability & Quality
- [ ] Add better API error standardization + requestId correlation on all APIs
- [ ] Add regression tests for:
  - invite token expiry & single-use
  - CSRF required on write routes
  - rate-limit behavior across instances
- [ ] Add post-deploy checklist + rollback plan
- [ ] Fix any remaining garbled/encoding UI strings if still present

---

### P3 — Product Improvements (UX / Clarity / Workflow)

#### Home / Landing
- [ ] Add explanation of package name (e.g. “Growth”) on Home
- [ ] Leads from direct WhatsApp should be recorded into dashboard
- [ ] Add payment info: minimum payment + 1x24h verification after “Daftar Sekarang”
- [ ] Add instruction: send payment proof to admin after registration
- [ ] Clarify custom domain pricing (“additional + Rp xxxx”)
- [ ] Add branding tagline: **“Kapanpun dan Dimanapun”**

#### Admin Dashboard
- [ ] Fix bug: sales not activated by admin but still accessible via public domain
- [ ] Show package period information in Admin → Sales Management

#### Sales Dashboard
- [ ] Replace infinity icon with text “Unlimited”
- [ ] Allow subdomain format: `namasales.mobil360` (Growth plan)
- [ ] Clarify Growth plan URL format: `mobil360/nama-sales`
- [ ] Highlight active package: bold period date + active status icon
- [ ] Car form: limit transmission options to 2 values
- [ ] Car price (OTR): format with thousand separators
- [ ] Gallery: add cover photo selection
- [ ] Add car condition variation (Baru / Bekas)
- [ ] Overview section links to car list

#### Public Sales Page
- [ ] Fix unit status not syncing with backend on sales card/profile
- [ ] Improve CTA text: “Hubungi langsung, silakan hubungi nomor di bawah”

---

### P4 — Docs / Ops
- [ ] Add README (local run, env, prisma migrate, deploy)
- [ ] Add Operations runbook (incident: “lemot”, error spikes, DB issues)
- [ ] Add Architecture overview (routes/modules/data)

---

## Definition of Done
A task is DONE only if:
- paths changed are listed,
- verification steps exist (manual + automated),
- CI passes,
- no secret leaks,
- no new lint/type/build errors.

## Change Log
- 2025-12-14: Governance system created (SSOT docs)
- 2025-12-14: Completed P0 Security baseline (invite, CSRF global, shared rate-limit, env validation, CSP)
- 2025-12-14: Added P3 Product Improvements from founder notes (Home/Admin/Sales/Public)
- 2025-12-14: P1.1 monitoring added (API `x-request-id` + `server-timing`, Vercel Analytics + Speed Insights)
