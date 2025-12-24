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

### P0 — Stability (Must)
- [x] Fix SSR Prisma crash on dynamic routes
  - Validate dynamic route params (Number.isInteger)
  - Enforce Prisma singleton usage in App Router SSR
  - Wrap Prisma queries with try/catch → notFound()
  - Use explicit `select` to avoid overfetch
  - Target: app/(dashboard)/dashboard/(protected)/promos/[id]/page.tsx
  - Verification steps:
    - Open `/dashboard/promos/invalid` -> Not Found (no server crash).
    - Open `/dashboard/promos/1` (existing promo) -> page loads normally.
    - `npm run typecheck` and `npm test`.
- [x] Fix Turbopack invalid sourcemap error in dev (Next.js 16)
  - Fix: run Turbopack dev with `--disable-source-maps` (invalid sourcemap warning goes away)
  - Scripts:
    - `npm run dev` (Turbopack + disable sourcemaps)
    - `npm run dev:webpack` (fallback)
  - Verification steps:
    - Run `npm run dev`, open the app, confirm no `Turbopack invalid sourcemap` warning in console.
    - `npm run typecheck` and `npm test`.
- [x] Fix Prisma validation error on testimonials/[id] route (missing id param)
  - Root cause: handler memanggil Prisma dengan `id = NaN/invalid` saat route dipanggil tanpa param valid (e.g. `/api/testimonials/undefined`).
  - Fix: validasi `id` harus integer > 0 sebelum query/update/delete.
  - Path: `app/api/testimonials/[id]/route.ts`
  - Verification steps:
    - Call `/api/testimonials/undefined` -> `400 { error: "Invalid id" }` (no Prisma crash).
    - Edit/delete testimonial valid tetap berfungsi.
    - `npm run typecheck` dan `npm test`.
- [x] Fix PrismaClientValidationError: testimonial.findUnique() "Argument `id` is missing" in EditTestimonialPage.
  - Root cause: page membaca `params.id` langsung (di Next 16 bisa berupa Promise) sehingga `id` invalid -> Prisma error.
  - Fix: `await params`, validasi `id` integer > 0, guard Prisma query dengan try/catch + `notFound()`.
  - Path: `app/(dashboard)/dashboard/(protected)/testimonials/[id]/page.tsx`
  - Verification steps:
    - Buka `/dashboard/testimonials` lalu klik Edit -> halaman edit tampil (tidak error/404).
    - Buka `/dashboard/testimonials/invalid` -> Not Found (tanpa crash Prisma).
    - `npm run typecheck` dan `npm test`.
- [x] Add testimoni > Periksa data testimoni.
  - Root cause: validasi FE menampilkan pesan generik sehingga user tidak tahu field mana yang invalid; juga error API tidak dibaca.
  - Fix:
    - testimonial schema: trim + pesan error spesifik per field.
    - testimonial form: tampilkan field error pertama + parse error JSON dari API.
  - Paths:
    - `lib/validation.ts`
    - `components/forms/testimonial-form.tsx`
  - Verification steps:
    - Buka `/dashboard/testimonials/new`, isi Nama (>=2) + Pesan (>=5) + Rating 1-5, klik Simpan -> berhasil.
    - Coba submit Pesan pendek -> muncul error spesifik (bukan "Periksa data testimoni.").
    - `npm run typecheck` dan `npm test`.
  - [x] kolom status lead besarin lagi jadi text status bisa terbaca
    - Fix: perbesar lebar kolom Status jadi `w-[180px]`.
    - Path: `components/leads/leads-table.tsx`
    - Verification steps:
      - Buka `/dashboard/leads`, pastikan dropdown Status tidak kepotong dan teks status terbaca.
      - `npm run typecheck` dan `npm test`.
  - [x] Menu dashboard di mobile version, dibuat sticky
    - Fix: mobile dashboard nav dibuat `sticky` dengan offset di bawah Topbar.
    - Path: `components/layout/sidebar.tsx`
    - Verification steps:
      - Buka dashboard di mobile width, scroll ke bawah: menu tetap nempel (sticky) dan tidak nutup Topbar.
      - `npm run typecheck` dan `npm test`.
  - [x] in dashboard > add icon for: Total Mobil, Promo Aktif, Testimoni, Leads Terbaru
    - Fix: tambahkan icon SVG pada komponen `Stat` di halaman dashboard.
    - Path: `app/(dashboard)/dashboard/(protected)/page.tsx`
    - Verification steps:
      - Buka `/dashboard` -> card `Total Mobil`, `Promo Aktif`, `Testimoni`, `Leads Terbaru` menampilkan icon.
      - `npm run typecheck` dan `npm test`.
  - [x] in dashboard > all edit make a button like Hapus, color up to you
    - Fix: ubah semua link "Edit" di dashboard list menjadi tombol (button-styled link).
    - Paths:
      - `components/ui/link-button.tsx`
      - `app/(dashboard)/dashboard/(protected)/cars/page.tsx`
      - `app/(dashboard)/dashboard/(protected)/promos/page.tsx`
      - `app/(dashboard)/dashboard/(protected)/testimonials/page.tsx`
    - Verification steps:
      - Buka list Cars/Promos/Testimonials -> aksi "Edit" tampil sebagai tombol seperti "Hapus".
      - Klik Edit -> navigasi tetap normal.
      - `npm run typecheck` dan `npm test`.
  - [x] change color button whatsapp to green whatsapp
    - Fix: tombol WhatsApp di leads dibuat hijau (WhatsApp green).
    - Path: `components/leads/leads-table.tsx`
    - Verification steps:
      - Buka `/dashboard/leads` -> tombol WhatsApp berwarna hijau.
      - Klik WhatsApp -> tetap membuka chat dan update status.
      - `npm run typecheck` dan `npm test`.
  - [x] change color button whatsapp to green
    - Fix: standarisasi warna tombol WhatsApp jadi hijau WhatsApp (`#25D366`).
    - Paths:
      - `components/leads/leads-table.tsx`
      - `app/(public)/[salesSlug]/page.tsx`
      - `app/(public)/car/[carIdAndSlug]/page.tsx`
      - `components/forms/landing-signup-form.tsx`
    - Verification steps:
      - Cek tombol WhatsApp di dashboard leads, halaman profil sales, halaman detail mobil, dan popup signup -> semua hijau WhatsApp.
      - `npm run typecheck` dan `npm test`.
    - [x] http://localhost:3000/dashboard/leads, change WhatsApp button to green
      - Path: `components/leads/leads-table.tsx`
      - Verification: buka `/dashboard/leads` dan pastikan tombol WhatsApp berwarna hijau.
    - [x] change this button to green (WhatsApp button on Leads table)
      - Path: `components/leads/leads-table.tsx`
    - [x] Fix hydration mismatch in LeadsTable.
      - Root cause: render memakai `Date.now()` (timeAgo) dan `toLocaleString()` yang bisa beda saat SSR vs client hydrate.
      - Fix: render kolom waktu hanya setelah hydration (`useEffect` set hydrated) sehingga SSR dan initial client render sama.
      - Path: `components/leads/leads-table.tsx`
      - Verification steps:
        - Buka `/dashboard/leads`, pastikan tidak ada warning hydration mismatch di console.
        - `npm run typecheck` dan `npm test`.
      Cause: timeAgo() uses Date.now(), SSR shows "37m lalu" while client shows "36m lalu".

      Do:
      - Prevent timeAgo from running during SSR.
      - Render "-" on server, compute timeAgo on client after mount
        OR pass a fixed `now` from server and reuse it on client.

      Target:
      components/leads/leads-table.tsx

      Result:
      - No hydration warning
      - Relative time still works
      - No extra refactor

---

### P1 — Performance (Now)
- [x] Add production-grade performance monitoring (Vercel Analytics/Speed Insights + server timings)
- [ ] Identify top slow routes (p95) in prod and optimize one-by-one (query + caching + indexes)
- [ ] Add caching strategy for hot public DB reads (ISR + server cache with TTL/tag)
- [ ] Reduce cold-start / heavy server work (sharp, middleware, auth checks)
- [ ] Add bundle analysis + reduce client JS further where possible

### P1.0 - Performance Public Sales Page
- [x] Make Public Sales Page feel instant (skeleton + optimized listing API + caching + image lazy + perf logs)
  - Fix:
    - Remove server-side overfetch of `sales.cars` (avoid `include: { cars: { include: images } }` on page render).
    - Add public cars API with cursor pagination + minimal select + cache headers.
    - Add route segment skeleton loader for `/[salesSlug]`.
    - Prevent mass image preloads by disabling `priority` on listing cards and forcing 1 image per card.
    - Add optional perf logs (server + client) behind env flags.
  - Paths:
    - `app/(public)/[salesSlug]/page.tsx`
    - `app/(public)/[salesSlug]/loading.tsx`
    - `app/api/public/sales/[salesSlug]/cars/route.ts`
    - `components/sales/car-card.tsx`
    - `components/sales/car-image-slider.tsx`
  - Env flags:
    - Server: `PERF_LOG=1`
    - Client: `NEXT_PUBLIC_PERF_LOG=1`
  - Verification steps:
    - Open `/{salesSlug}` and confirm skeleton grid appears immediately (no long spinner).
    - DevTools > Network: first fetch hits `/api/public/sales/{salesSlug}/cars?limit=12`, response includes `Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=300`.
    - Click "Muat lebih banyak" and confirm more items append and `nextCursor` advances.
    - DevTools > Network: listing cards do not preload all images at once (no `priority` preloads).
    - Run `npm run typecheck` and `npm test`.
    You are Codex working inside the Mobil360 repo. Goal: make Public Sales Page feel instant by fixing slow loader + slow data. Implement: non-blocking first paint (skeleton), faster API query (limit/select/index-friendly order), caching (revalidate + HTTP cache), image optimizations (thumbnail + lazy), and basic performance instrumentation.

    SCOPE (do all, end-to-end):
    1) UX: Replace long spinning loader with skeleton cards and progressive rendering.
    2) Data: Optimize public listings query (pagination, minimal select, avoid heavy includes).
    3) Cache: Add server/cache strategy so repeated visits are fast.
    4) Images: Ensure cards load small thumbnails, lazy load, avoid downloading full photos.
    5) Measure: Add simple timing logs for API + server render to confirm improvements.

    CONSTRAINTS:
    - No scope creep outside public sales listing + API endpoint + thumbnail usage.
    - Keep existing UI theme; only adjust loader/skeleton and listing fetch behavior.
    - Must be production-safe and not break SEO.

    TASKS (IMPLEMENTATION DETAILS):

    A) PUBLIC SALES PAGE — INSTANT FIRST PAINT
    - If using Next.js App Router:
      - Add /app/(public)/sales/loading.tsx (or correct route) rendering skeleton grid (8–12 cards).
      - Use <Suspense> around listings component so layout/header/filter render immediately.
      - Ensure page does NOT block on fetching listings before returning HTML if possible; prefer RSC streaming.
    - If using Pages Router:
      - Render skeleton while SWR/React Query fetches client-side, OR server-render first chunk then hydrate.

    Skeleton spec:
    - Grid same as card layout (mobile 1 col, md 2, lg 3/4).
    - Card skeleton includes: image block, title line, price line, meta line.
    - Remove indefinite spinner; if you keep spinner, show only for <300ms then skeleton.

    B) API / DB QUERY OPTIMIZATION
    Find public listings API route/handler (e.g. /api/public/listings or route.ts).
    Refactor query:
    - Default limit: 12 (configurable via query param `limit` with max cap 24).
    - Pagination: cursor-based:
      - accept `cursor` (listing id or createdAt+id) and return `nextCursor`.
    - Order: index-friendly orderBy `createdAt desc` (or `updatedAt desc`) and ensure DB index exists.
    - MINIMAL SELECT: only return fields needed for cards:
      - id, title/name, price, year, brand, model, city, createdAt, slug
      - thumbnailUrl OR one photo only: photos: { take: 1, select: { url, width, height, blurDataUrl } }
    - Avoid returning all photos, all relations, or large text fields.

    Add indexes via Prisma schema if missing:
    - Listing: @@index([createdAt]), @@index([status, createdAt]) if filtering by status/public
    - If filtering by salesId/subdomain: @@index([salesId, createdAt])

    C) CACHING STRATEGY
    - For server fetch (Next):
      - Use fetch with `{ next: { revalidate: 60 } }` for public listing data.
    - For API route:
      - Set HTTP caching headers:
        - `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`
      - Ensure it’s safe: only for public data (no auth).
    - If you already have an internal fetch wrapper, add these options there.

    D) IMAGE OPTIMIZATION (BIG IMPACT)
    - Ensure listing cards use Next/Image with:
      - `sizes` set properly for responsive
      - `loading="lazy"` (default) + `placeholder="blur"` when blurDataUrl exists
    - Ensure cards use thumbnail sized asset, not original:
      - If you store images: create/use `thumbnailUrl` (e.g. from storage transform or pre-generated).
      - If you can’t transform now: at least request smaller size via provider params (Cloudinary/imgix/etc).
    - Never load more than 1 image per card on initial grid.
    - Confirm network payload: thumbnails should be small (<100–200KB typical).

    E) PERFORMANCE INSTRUMENTATION (LIGHTWEIGHT)
    - Add timing logs in API route:
      - `db_ms`, `total_ms`, and `count`.
    - Add timing in server component/page:
      - measure fetch duration.
    - Only log in development OR behind an env flag `PERF_LOG=1`.

    ACCEPTANCE CRITERIA (VERIFY):
    1) Public sales page shows skeleton grid immediately (no long spinner).
    2) API returns within ~200–500ms locally for limit=12 (or faster than before), and payload is smaller (confirm in DevTools).
    3) Repeat reload should be faster due to cache (verify response headers include s-maxage and revalidate behavior).
    4) Network: no full-size images loaded for cards; only thumbnails.
    5) Pagination works: `nextCursor` returns and loading more appends items without blocking.

    DELIVERABLES:
    - Code changes with clear commits.
    - Update any relevant docs or comments.
    - Provide a short “Verification Steps” section in PR description:
      - DevTools screenshots not needed; just steps and expected numbers.

    Now implement it. Start by locating the public sales route/page and the public listings API endpoint, then apply changes A–E. Ensure TypeScript types are correct and add small helper types for cursor pagination.
   - [x] image listing mobil jadi tidak muncul
     - Root cause: listing memakai Supabase `render/image` thumbnail URL; jika fitur image transform belum aktif, request 404 sehingga gambar kosong.
     - Fix: fallback otomatis ke URL original jika thumbnail render gagal (`onError` -> use original).
     - Path: `components/sales/car-image-slider.tsx`
     - Verification:
       - Buka `/{salesSlug}` dan pastikan foto di kartu mobil muncul (baik thumbnail berhasil maupun fallback ke original).
       - DevTools Network: jika endpoint `/storage/v1/render/image/...` 404, gambar tetap muncul dari `/storage/v1/object/public/...`.
    ### P1.0.1 - Performance Public Sales Page
      - [x] oke set juga perubahan di public sales page barusan ke detailpagenya (berarti tidak 
            pakai loader svg kaya sekarang)
        - Fix: add route-level skeleton loader for public car detail so it doesn't use the global SVG spinner.
        - Path: `app/(public)/car/[carIdAndSlug]/loading.tsx`
        - Verification:
          - Open `/car/{id}-{slug}` with slow 3G throttling and confirm skeleton renders (no SVG spinner).
      - [x] fix slider sekarang jadi hilang, ganti model slider dengan style yang modern dan ketika 
            di mobile version bisa di geser pakai jari
        - Root cause: slider controls used garbled characters and lacked touch-friendly swipe UX.
        - Fix: replace slider with modern scroll-snap carousel + dots; swipe works naturally on mobile; keep thumbnail fallback behavior.
        - Path: `components/sales/car-image-slider.tsx`
        - Verification:
          - Open `/car/{id}-{slug}` and swipe the image area; dots update and desktop arrows work on `sm+`.
      - [x] loader skeleton masih tidak sesuai dengan bentuk section aslinya, kamu sesuaikan dengan 
            bentuk asli section yang sebenarnya
        - Fix: refactor `/{salesSlug}` loading UI to match real sections (header, profile, filters, listing grid, promo/testimoni blocks).
        - Path: `app/(public)/[salesSlug]/loading.tsx`
        - Verification:
          - Open `/{salesSlug}` with throttling and confirm skeleton layout matches the page structure (not just plain cards).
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

### P3.1
- [x] tambah favicon disemua page, baik itu dashboard, home, atau sales page dengan favicon ini
     R:\RDPA\Ryzens-hub\mobil360\public\img\favicon.png
  - Fix: set favicon globally via root layout metadata + explicit `<link rel="icon">` so it applies to home/dashboard/public routes.
  - Path: `app/layout.tsx`
  - Verification:
    - Open `/`, `/dashboard`, and `/{salesSlug}` and confirm favicon shows in browser tab.
    - `npm run typecheck` and `npm test`.
- [x] Global refactor:
    - Replace "mobil360" → "mobilhub"
    - Replace "mobil360.web.id" → "mobilhub.id"

    IMPORTANT:
    - Do NOT change Supabase config
    - Do NOT rename or modify:
      SUPABASE_STORAGE_BUCKET_NAME="mobil360-images"

    Only update branding and domain references.
    No logic changes.
  - Applied to UI copy, SEO config, and domain defaults (kept Supabase bucket name unchanged).
  - Paths:
    - `app/layout.tsx`
    - `app/(public)/[salesSlug]/page.tsx`
    - `components/home/home-content.tsx`
    - `components/layout/sidebar.tsx`
    - `components/layout/topbar.tsx`
    - `components/leads/leads-table.tsx`
    - `components/forms/landing-signup-form.tsx`
    - `components/forms/login-form.tsx`
    - `components/public/sales-dealer-page.tsx`
    - `components/public/sales-above-fold.tsx`
    - `app/(public)/brand/[brandSlug]/page.tsx`
    - `lib/seo.ts`
    - `lib/env.ts`
    - `middleware.ts`
    - `.env.example`
    - `prisma/seed.ts`
  - Verification:
    - Search repo: no `mobil360.web.id` left (except local `.env`), UI labels show MobilHub.
    - Confirm `SUPABASE_STORAGE_BUCKET_NAME` is still `mobil360-images`.
    - `npm run typecheck` and `npm test`.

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
- [X] add new menu 'Harga', diklik ke section harga
- [X] switch section jadi, Header > Hero > Keunggulan > Harga > Sales Pilihan > Daftar Sales > Footer
- [x] Add loader page, use this loader R:\RDPA\Ryzens-hub\mobil360\public\img\loader.svg

#### Admin Dashboard
- [x] Fix bug: sales not activated by admin but still accessible via public domain
- [x] Fix bug: error when admin adds new sales
- [ ] Show package period information in Admin → Sales Management
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-redblue.png
- [x] Add loader page, use this loader R:\RDPA\Ryzens-hub\mobil360\public\img\loader.svg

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
  - [x] https://www.mobil360.web.id/dashboard/cars/15, dibusiness package > Edit image, lalu simpan ada error Gagal menyimpan data pas insert data image ke 9
  - [x] Add loader page, use this loader R:\RDPA\Ryzens-hub\mobil360\public\img\loader.svg
  - [x] Add promo > Periksa kembali data promo.
    - Root cause: validasi FE terlalu ketat (min title/description) dan error message terlalu generik.
    - Fix:
      - promo schema: trim + minimal 1 karakter + message spesifik.
      - promo form: tampilkan field error pertama + baca error JSON dari API.
    - Paths:
      - `lib/validation.ts`
      - `components/forms/promo-form.tsx`
    - Verification steps:
      - Buka `/dashboard/promos/new`, isi judul singkat (mis. "DP") + deskripsi, klik Simpan -> berhasil.
      - Coba submit judul kosong/spasi -> muncul error spesifik.
      - `npm run typecheck` dan `npm test`.
  - [x] edit promo > 404 This page could not be found.
        - Root cause: Next.js App Router params kadang berupa Promise; page promos/[id] membaca `params.id` langsung sehingga jadi `NaN` -> `notFound()`.
        - Fix: `await params` sebelum parse id (konsisten dengan page lain di dashboard).
        - Path: `app/(dashboard)/dashboard/(protected)/promos/[id]/page.tsx`
        - Verification steps:
          - Buka `/dashboard/promos` lalu klik Edit pada promo -> halaman edit tampil (tidak 404).
          - `npm run typecheck` dan `npm test`.
  #### P.0 - Sales Dashboard
  - [x] - Lihat profil publik, dibuat open new tab
  - [x] - Semua menu sidebar kiri dikasih icon sesuai kategorinya
    - Paths:
      - `app/(dashboard)/dashboard/(protected)/page.tsx`
      - `components/layout/sidebar.tsx`
      - `lib/constants.ts`
    - Verification:
      - Klik "Lihat profil publik" dari dashboard -> terbuka di tab baru.
      - Sidebar desktop & mobile nav menampilkan icon sesuai menu.
      - `npm run typecheck` dan `npm test`.
  - [x] - https://mobilhub.id/dashboard/login ditambah logo  
         R:\RDPA\Ryzens-hub\mobil360\public\img\logo-gradation-mobilhub
    - Path: `app/(dashboard)/dashboard/login/page.tsx`
    - Verification:
      - Buka `/dashboard/login` dan pastikan logo MobilHub muncul di atas judul.
      - `npm run typecheck` dan `npm test`.
  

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
- [x] Add loader page, use this loader R:\RDPA\Ryzens-hub\mobil360\public\img\loader.svg
- [x] di mobile version, menu tidak muncul
  - Fix: tambah mobile menu (horizontal scroll) untuk link section Profil/Katalog/Promo&Testimoni/Kontak.
  - Path: `app/(public)/[salesSlug]/page.tsx`
  - Verification steps:
    - Buka public sales page di mobile width, menu section tampil dan bisa di-scroll.
    - Tap menu -> scroll ke section yang benar.
    - `npm run typecheck` dan `npm test`.
- [x] di menu, hilangkan button Buat Profil Anda
  - Fix: hapus CTA "Buat profil Anda" dari header public sales page.
  - Path: `app/(public)/[salesSlug]/page.tsx`
  - Verification steps:
    - Buka public sales page -> header tidak menampilkan tombol "Buat profil Anda".
    - `npm run typecheck` dan `npm test`.
- [x] dimenu versi mobile, buat jadi hamburger menu
  - Fix: ganti menu mobile jadi hamburger + overlay menu section.
  - Paths:
    - `components/public/sales-mobile-menu.tsx`
    - `app/(public)/[salesSlug]/page.tsx`
  - Verification steps:
    - Buka public sales page di mobile width -> icon hamburger muncul.
    - Tap hamburger -> menu muncul, tap item -> scroll ke section, tap backdrop/Esc -> menu tertutup.
    - `npm run typecheck` dan `npm test`.
    - [x] Refactor public sales profile page (responsive, mobile-first) so car listings appear immediately above-the-fold. UI/layout only: NO schema/API changes, keep existing data fetching.
      - Fix: add new mobile-first above-the-fold layout with listing + sticky CTAs + message drawer; remove inline lead forms and disable floating WA.
      - Paths:
        - `components/public/sales-above-fold.tsx`
        - `components/forms/lead-form.tsx`
        - `app/(public)/[salesSlug]/page.tsx`
      - Verification:
        - Mobile & desktop first screen shows at least 1 car card.
        - Sticky CTAs work (WA/Call/Message), Message opens drawer and "Tanya unit ini" pre-fills Minat mobil.
        - No duplicated lead forms on page and no console errors.
        - `npm run typecheck` and `npm test`.

    GOAL
    - First screen shows at least 1 car card on both mobile and desktop.
    - Contact CTAs always accessible (sticky).

    LAYOUT RULES

    MOBILE (<=768px)
    1) Compact header (max ~120px height):
      - avatar + name + city + 1-line tagline
      - primary CTA: WhatsApp
      - secondary CTA: Call (icon/button)
      - badges minimized
    2) Immediately render "Unit tersedia (N)" + listing:
      - 1-column cards, big image, price prominent
      - quick filter chips row (Brand/Harga/Tahun/Transmisi) horizontal scroll
    3) Sticky bottom bar:
      - WhatsApp (primary), Call, Message
      - Message opens bottom-sheet/drawer form (NOT inline on page)
      - From each car card add "Tanya unit ini" => opens drawer and auto-fills Minat mobil
    4) Move Promo/Testimoni/Contact details BELOW listing:
      - Promo & Testimoni as accordion sections
      - Remove any duplicated forms/contacts on page

    DESKTOP (>=769px)
    1) Top area: compact profile card (left) + sticky contact card (right):
      - profile card: avatar/name/city/tagline + 2 CTA (WA primary, Call secondary)
      - right sticky card: WhatsApp + Call + "Kirim pesan" button
      - "Kirim pesan" opens modal (or right-side panel), not a full tall form above listing
    2) Listing is main content directly under top area:
      - grid 2–3 columns
      - filters row above grid
    3) Promo/Testimoni below listing (can be side-by-side sections), not above.

    CLEANUP
    - Remove duplicated contact/form blocks (only one form via drawer/modal + optional footer contact summary).
    - Ensure HTML structure valid (no hydration issues).
    - Keep existing components where possible: just reorganize, add Drawer/Modal component if needed.

    DELIVER
    - Files changed + brief notes
    - Verify: first screen shows listing, sticky CTAs work, "Tanya unit ini" pre-fills form, no console hydration warnings.

    - [x] Create/Refactor PUBLIC Sales Page to match Mobil360 theme but with UI structure inspired  
     by Mobil123 dealer page (NOT copying exact design).
      - Implemented dealer-style layout: sidebar profile + stats + sticky lead form, listing grid + filters, mobile sticky CTA bar + message drawer with prefill.
      - Paths:
        - `components/public/sales-dealer-page.tsx`
        - `app/(public)/[salesSlug]/page.tsx`
      - Verification:
        - Open `/{salesSlug}` on mobile: listing appears first, bottom CTA sticks, "Pesan" opens drawer, "Kontak" pre-fills Minat mobil.
        - Open `/{salesSlug}` on desktop: sidebar lead form is sticky and "Kontak" scrolls to form.
        - Promo/Testimoni/Kontak sections still render below listing.
        - `npm run typecheck` and `npm test`.

      Target route:
      - /{salesSlug} (existing public sales page)
      Goal: first screen shows car listings grid + fast contact actions.

      STRUCTURE (RESPONSIVE)

      Desktop layout (>=1024px):
      A) Top section
      - Title: Sales/Dealer name (e.g. "Dicky" or "BYD Arista Bandung Suci" style)
      - Small meta row: city + short address (if exists) + share button (optional)

      B) 3-column main layout:
      LEFT (sidebar, fixed width):
      - “Lokasi” card: city + address + google maps link (if address exists)
      - Contact card: WhatsApp (primary), Call (secondary), “Kirim pesan” (opens modal)
      - Optional: badges/plan (small)

      CENTER (main):
      - Filter bar row:
        - Merek (brand) dropdown/chips
        - Model dropdown/chips (optional if data exists)
        - Sort dropdown (Terbaru / Harga rendah / Harga tinggi)
      - Listings grid:
        - 3 columns cards (responsive 2–3)
        - Card shows: main photo, price, title (year+brand+model), condition, km, transmission
        - Card CTA: “Kontak” + “WhatsApp”
        - Favorite/Save icon optional

      RIGHT (optional narrow or hidden):
      - If needed: sticky mini CTA or promo card. Otherwise omit to keep clean.

      Mobile layout (<=1023px):
      - Header compact: sales name + city + WhatsApp button
      - Horizontal filter chips row (brand/model/sort)
      - 1-column listing cards (big image)
      - Sticky bottom bar: WhatsApp + Call + Message (Message opens bottom sheet form)
      - Location shown as collapsible card near top

      FUNCTIONAL REQUIREMENTS
      - Listings must be above-the-fold (at least 1 card visible without scroll on common mobile).
      - Filters/sort are client-side (based on initial list) unless server already supports query params.
      - “Kontak/WhatsApp” buttons:
        - WhatsApp opens wa.me with sales phone and optional prefilled text
        - Message opens form; if opened from a listing card, auto-fill “Minat mobil”
      - Remove duplicated contact forms/sections; keep only ONE message form (modal/drawer).

      CONSTRAINTS
      - Use Mobil360 Tailwind theme/components (cards/buttons).
      - No schema changes, no new external APIs.
      - Avoid hydration issues: don’t render relative time via Date.now() on SSR unless snapshot.

      DELIVER
      - Files changed
      - Verify: /{salesSlug} shows listing grid first, filters work, sticky CTA works on mobile, no console errors.
  - [x] edit mobil in http://localhost:3000/dashboard/cars/15
      - Root cause: edit mobil melakukan banyak operasi image (reorder/update/create) dalam interactive transaction; di dev bisa kena default Prisma interactive transaction timeout lalu muncul error "Transaction not found".
      - Fix: naikkan timeout transaction + validasi `id` param agar tidak memicu query invalid.
      - Path: `app/api/cars/[id]/route.ts`
      - Verification:
        - Buka `/dashboard/cars/15`, edit gambar (reorder + tambah sampai limit plan), klik Simpan -> sukses tanpa error "Transaction not found".
        - Call `/api/cars/invalid` -> `400 { error: "Invalid id" }`.
        - `npm run typecheck` dan `npm test`.
#### P.0 - Public Sales Page
- [x] - Di versi desktop: Section listing mobil pindah ke bawah card header sales (jadi section 
       kedua)
- [x] - Di versi desktop: Card Unit tersedia, Testimoni, Promo Aktif, Kota, dipindah ke card atas 
       yang ada whatsapp dan telepon (button whatsapp dan telepon dikecilin aja)
- [x] - Section Hubungi Langsung dihilangkan saja, karna jadi double informasi dengan section header 
       sales
- [x] - Di versi desktop: form kirim pesan pindah kebawah section listing mobil (popup form tetap 
       berjalan)
- [x] - Button Kontak dan whatsapp (yang ada dilisting mobil) dipindah kedalam card mobil (button 
      Kontak dikasih warna)
- [x] - page sales dikasih background warna gradasi sesuai thema kita (navy & merah)
  - Fix: desktop layout pakai header card + listing jadi section kedua; stats digabung di header; lead form pindah ke bawah listing + popup tetap ada; CTA buttons masuk ke dalam card mobil; background pakai gradasi navy+merah.
  - Paths:
    - `components/public/sales-dealer-page.tsx`
    - `components/sales/car-card.tsx`
    - `app/(public)/[salesSlug]/page.tsx`
  - Verification:
    - Desktop `/{salesSlug}`: header card tampil dulu, listing di bawahnya, form "Kirim pesan" di bawah listing, section "Hubungi langsung" tidak tampil.
    - CTA "Kontak" (berwarna) + "WhatsApp" muncul di dalam card mobil.
    - Background page terlihat gradasi navy & merah.
    - `npm run typecheck` dan `npm test`.
    #### P.0.1 - Public Sales Page
    - [x] - di header card sales, Kirim pesan muncul popup aja, namun section form kirim pesan tetap 
           ada
    - [x] - Section listing mobil juga ditambah card aja dengan background putih dan dibuat menyatu 
           dengan section filter listing mobil diatasnya
    - [x] - section promo dibuat full width (taruh dibawah section listing mobil)
    - [x] - section kirim pesan dipindah ke samping kiri Testimoni (jadi kiri testimoni, kanan form 
           kirim pesan)
    - [x] - kasih floating WA button (dengan animasi bounce smooth atau goyang-goyang)
    - [x] - difooter: Powered by mobilhub.id jadi:
           Powered by (logo mobilhub yang ada disini R:\RDPA\Ryzens-hub\mobil360\public\img\logo-gradation-mobilhub.png)
    - [x] - section testimoni: jika tidak ada gambar, maka pakai gambar dummy user
      - Paths:
        - `components/public/sales-dealer-page.tsx`
        - `app/(public)/[salesSlug]/page.tsx`
      - Verification:
        - Desktop `/{salesSlug}`: tombol "Kirim pesan" di header membuka popup; section form "Kirim pesan" tetap tampil (sebelah Testimoni).
        - Listing+filter tampil dalam satu card putih.
        - Promo full width di bawah listing; Testimoni kiri, form kanan.
        - Floating WhatsApp muncul di desktop dan animasi berjalan.
        - Footer menampilkan "Powered by" + logo gradation MobilHub.
        - Testimoni tanpa foto menampilkan avatar dummy.
        - `npm run typecheck` dan `npm test`.
    - [x] - floating wa ganti jadi icon Whatsapp aja
    #### P.0.2 - Public Sales Page
    - [x] - di mobile version: tampilang listing dibuat 2 kolom aja
    - [x] - di mobile version: jarak antara section card sales dan promo di dekatkan lagi
    - [x] - di desktop version: popup form yang muncul saat klik kirim pesan/ Kontak, jangan ada 
         slider up/down kanan
    - [x] - di listing card mobil, jika salah satu mobil tidak mengisi warna, button kontak dan 
         whatsapp jadi tidak sejajar antar card mobil, dibuat jadi sejajar
    - [x] - rapihkan tampilan card listing khusus mobile (2 kolom): font/spacing lebih compact dan tombol WA tidak kepotong
      - Paths:
        - `components/public/sales-dealer-page.tsx`
        - `components/sales/car-card.tsx`
        - `app/(public)/[salesSlug]/page.tsx`
      - Verification:
        - Mobile `/{salesSlug}`: listing grid tampil 2 kolom.
        - Jarak dari section sales (akhir SalesDealerPage) ke promo lebih rapat.
        - Desktop: popup form tidak menampilkan scrollbar kanan (slider up/down).
        - Listing cards: row CTA ("Kontak"/"WhatsApp") sejajar walaupun field `Warna` kosong.
        - Mobile: tombol WhatsApp tampil sebagai "WA" (tidak terpotong) dan teks card lebih rapi.
        - `npm run typecheck` dan `npm test`.
    #### P.0.3 - Public Sales Page
    - 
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
- 2025-12-20: Added app loader pages (Next.js `loading.tsx`) using the shared `public/img/loader.svg`.
- 2025-12-20: Fixed SSR crash on `/dashboard/promos/[id]` by validating params and guarding Prisma queries.
- 2025-12-20: Fixed Turbopack dev invalid sourcemap warnings by running with `--disable-source-maps` (kept a webpack dev fallback script).
- 2025-12-20: Fixed Add Promo client validation to be less strict and show specific field/API errors.
- 2025-12-20: Fixed promo edit page 404 by awaiting App Router `params` before parsing id.
- 2025-12-20: Fixed testimonials `[id]` API route to return `400` on missing/invalid id instead of throwing Prisma validation errors.
- 2025-12-20: Fixed EditTestimonialPage to await route params and validate id before Prisma queries.
- 2025-12-20: Improved Add Testimoni validation/error messages (show field error + surface API errors).
- 2025-12-20: Widened Leads Status column so status text is readable.
- 2025-12-20: Made dashboard mobile menu sticky.
- 2025-12-20: Added icons to dashboard stats cards (cars/promos/testimonials/leads).
- 2025-12-20: Styled dashboard "Edit" actions as buttons for consistency with "Hapus".
- 2025-12-20: Changed dashboard WhatsApp button color to WhatsApp green.
- 2025-12-20: Standardized all WhatsApp CTA buttons to official WhatsApp green (#25D366).
- 2025-12-20: Fixed LeadsTable hydration mismatch by deferring time rendering until after hydration.
- 2025-12-20: Added mobile menu on public sales page header.
- 2025-12-20: Removed "Buat profil Anda" button from public sales page header.
- 2025-12-20: Replaced public sales mobile menu with hamburger overlay.
- 2025-12-20: Refactored public sales profile above-the-fold to show car listings immediately (mobile-first) with sticky CTAs and drawer message form.
- 2025-12-20: Refactored public sales page to dealer-style layout (Mobil123-inspired structure) with sidebar lead form, client-side filters, and mobile sticky CTAs.
- 2025-12-20: Fixed edit mobil image update transaction error by increasing Prisma interactive transaction timeout on `/api/cars/[id]`.
- 2025-12-20: Added global favicon for all pages (home/dashboard/public) via `app/layout.tsx`.
- 2025-12-20: Global branding refactor (Mobil360 → MobilHub, mobil360.web.id → mobilhub.id) without changing Supabase bucket config.
- 2025-12-22: P0 Sales Dashboard: open public profile in new tab + add sidebar icons.
- 2025-12-22: P0 Public Sales Page: desktop layout adjustments (header/stats/listing/form), move CTAs into car card, add navy+red gradient background, remove duplicate "Hubungi langsung" section.
- 2025-12-22: P0.1 Public Sales Page: header message popup, listing card unification, promo full width, testimonial+form split, floating WhatsApp, footer powered-by logo, dummy testimonial avatar.
- 2025-12-22: P0.1 Public Sales Page: changed floating WhatsApp CTA to icon-only button.
- 2025-12-22: Added MobilHub logo to `/dashboard/login`.
- 2025-12-22: P0.2 Public Sales Page: mobile 2-column listing, tighter promo spacing, hide popup scrollbar, align card CTAs.
- 2025-12-22: P0.2 Public Sales Page: tidy mobile 2-column card layout (compact spacing + WA label).
- 2025-12-24: P1.0 Public Sales Page performance (skeleton loading, public cars API pagination + cache headers, prevent mass image preloads, optional perf logs).
- 2025-12-24: Fix listing car images not showing by falling back to original image when Supabase thumbnail render fails.
- 2025-12-24: P1.0.1 public perf polish (detail page skeleton loader, swipeable carousel slider, sales page skeleton matched to real sections).

## Verification Steps (Manual)
- Refresh Home (`/`) with throttling (DevTools) and confirm loader appears.
- Navigate Dashboard pages (e.g. `/dashboard/cars` ⇄ `/dashboard/leads`) and confirm loader appears on route transitions when data is loading.
