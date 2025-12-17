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
- [x] Fix bug: Lead status update throws `Failed to execute 'json' on 'Response':     
      Unexpected end of JSON input`
  - Root cause: FE calls `res.json()` but API sometimes returns empty/non-JSON body (204/HTML/error without JSON)
  - Fix (FE hardening): implement `safeJson()` (read `res.text()` first, parse only if non-empty) and improve error handling
  - Fix (API hardening): ensure status update route always returns JSON on both success and error (no 204)
  - Paths (expected):
    - `app/api/leads/[id]/status/route.ts` (or equivalent lead-status route)
    - Lead status UI fetch caller in `components/leads/*` and/or `app/dashboard/*`
  - Verification steps:
    - Change lead status in UI (NEW → CONTACTED → FOLLOW_UP → DEAL → LOST) and confirm no console error
    - DevTools → Network: PATCH returns `200` with JSON body `{ ok: true, lead: ... }`
    - Simulate failure (invalid status / missing CSRF): response still JSON `{ error: ... }`, UI shows message, no `res.json()` crash
    - `npm run typecheck` and `npm run build` pass
---

### P3 — Product Improvements (UX / Clarity / Workflow)

#### Home / Landing
- [x] Add explanation of package name (e.g. “Growth”) on Home
- [ ] Leads from direct WhatsApp should be recorded into dashboard
- [x] Sales signup flow (Home):
  - Show popup after successful signup submission
  - Popup content:
    - Minimum payment information
    - Verification time: max 1x24h after clicking “Daftar Sekarang”
    - Instruction: send payment proof to admin
    - Custom domain note: “additional + Rp xxxx”
- [ ] Clarify custom domain pricing (“additional + Rp xxxx”)
- [x] Re-theme Mobil360 to MobilHub-style (navy/blue + red CTA) across Home + Public Sales + Dashboard + add modern icon
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-white.png
- [] add new menu 'Harga', diklik ke section harga
- [ ] switch section jadi, Header > Hero > Keunggulan > Harga > Sales Pilihan > Daftar Sales > Footer

#### Admin Dashboard
- [x] Fix bug: sales not activated by admin but still accessible via public domain
- [x] Fix bug: error when admin adds new sales
- [ ] Show package period information in Admin → Sales Management
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-redblue.png

#### Sales Dashboard
- [x] Replace infinity icon with text “Unlimited”
- [ ] Allow subdomain format: `namasales.mobil360` (Growth plan)
- [ ] Clarify Growth plan URL format: `mobil360/nama-sales`
- [ ] Highlight active package: bold period date + active status icon
- [ ] Car form: limit transmission options to 2 values
- [x] Car price (OTR): format with thousand separators
- [ ] Gallery: add cover photo selection
- [ ] Add car condition variation (Baru / Bekas)
- [ ] Overview section links to car list
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-redblue.png
- [x] Fix Invalid CSRF token when upload images car
  - Root cause: UI `await refresh()` tapi request masih pakai `csrfToken` state lama (kadang kosong) => server balas `Invalid CSRF token`.
  - Root cause tambahan (intermittent): banyak komponen memanggil `/api/csrf` saat mount sehingga token cookie berotasi (token A terkirim, tapi cookie sudah token B).
  - Fix:
    - gunakan token yang direturn dari `refresh()` untuk header `x-csrf-token` + payload/body.
    - buat `/api/csrf` idempotent (return token cookie yang sudah ada, tidak rotate) + `no-store`.
  - Paths:
    - `components/forms/car-images-upload.tsx`
    - `components/forms/car-form.tsx`
    - `components/forms/image-upload.tsx`
    - `components/forms/delete-button.tsx`
    - `components/forms/testimonial-form.tsx`
    - `components/forms/profile-form.tsx`
    - `components/forms/plan-form.tsx`
    - `components/forms/promo-form.tsx`
    - `components/admin/activate-sales.tsx`
    - `app/api/csrf/route.ts`
    - `lib/csrf.ts`
    - `components/lib/use-csrf-token.ts`
  - Verification steps:
    - Buka `/dashboard/cars/new` lalu klik upload galeri secepat mungkin: upload sukses, tidak ada error `Invalid CSRF token`.
    - Coba upload foto di form lain (promo/testimonial/profile): tetap sukses walau token belum sempat ke-load.
    - `npm run typecheck` dan `npm test`.
  - [x] http://localhost:3000/dashboard/cars/new, Tambah Galeri foto ada error Invalid CSRF token
  - [x] http://localhost:3000/dashboard/cars/15, Edit image, lalu simpan ada error Gagal menyimpan data


#### Leads (Sales Follow-up) — Phase 1 (Basic)
- [x] Add Lead Status field + UI:
  - Status: NEW, CONTACTED, FOLLOW_UP, DEAL, LOST
  - Default: NEW
  - Editable from leads list/detail (sales dashboard)
- [x] Add WhatsApp “Contact” button on each lead:
  - Opens WA with prefilled template message (name + context)
  - After click, auto-update status to CONTACTED and set lastContactedAt = now
- [x] Add “Last contacted” timestamp:
  - Store lastContactedAt
  - Show in leads list (e.g., “Last contacted: 2h ago”)
- [x] Add basic filters for sales:
  - Filter by status (NEW/CONTACTED/FOLLOW_UP/DEAL/LOST)
  - Sort by newest and by oldest (createdAt)
Notes:
- Phase 1 is intentionally simple (no reminders, no scoring, no automation).
- Must follow existing security rules (auth + CSRF on all write actions).

#### Public Sales Page
- [x] Fix unit status not syncing with backend on sales card/profile
- [x] Improve CTA text: “Hubungi langsung, silakan hubungi nomor di bawah”
- [x] Change color text menu name like (Profil dll) to white and hover red (red like existing theme)
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-white.png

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
- 2025-12-14: P3 quick fixes (Home package explanation + signup popup + tagline, admin add-sales error, unpaid sales hidden on public page, dashboard “Unlimited”, public CTA copy)
- 2025-12-14: Leads follow-up Phase 1 (lead status + lastContactedAt, WhatsApp contact action, filters/sort)
- 2025-12-14: Fixed public unit availability sync (show only isAvailable cars on home/profile + revalidate paths on car mutations)
- 2025-12-14: Formatted OTR price input with thousand separators (dashboard car form)
- 2025-12-14: Re-themed site to MobilHub-style navy/blue + red CTA (home/public/dashboard)
- 2025-12-14: Updated public sales menu colors (white + red hover) and switched logos to new assets
- 2025-12-17: Fixed intermittent `Invalid CSRF token` on image uploads by ensuring requests use the freshly fetched CSRF token (not stale state)
