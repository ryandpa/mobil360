# Mobil360 â€” PROJECT CONTROL (SSOT)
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
Priorities: **Security â†’ Performance â†’ Reliability â†’ Product UX â†’ Docs/Ops**.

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
  - Still intermittent slowness â†’ needs production profiling (P1)

## Task Board
Legend: [ ] TODO  [~] IN PROGRESS  [x] DONE  [!] BLOCKED

---

### P0 â€” Security (Must)
- [x] Replace plaintext password activation with one-time invite token + set-password flow
- [x] Enforce CSRF on ALL POST/PATCH/PUT/DELETE API routes + update clients to send x-csrf-token
- [x] Replace in-memory rate limiting with shared limiter (DB-backed)
- [x] Add env validation + fail-fast startup + .env.example + ensure .env ignored
- [x] Enable CSP safely (report-only dev, enforced prod) + HSTS only prod

### P0 â€” Stability (Must)
- [x] Fix SSR Prisma crash on dynamic routes
  - Validate dynamic route params (Number.isInteger)
  - Enforce Prisma singleton usage in App Router SSR
  - Wrap Prisma queries with try/catch â†’ notFound()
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

### P1 â€” Performance (Now)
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

    A) PUBLIC SALES PAGE â€” INSTANT FIRST PAINT
    - If using Next.js App Router:
      - Add /app/(public)/sales/loading.tsx (or correct route) rendering skeleton grid (8â€“12 cards).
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
      - Ensure itâ€™s safe: only for public data (no auth).
    - If you already have an internal fetch wrapper, add these options there.

    D) IMAGE OPTIMIZATION (BIG IMPACT)
    - Ensure listing cards use Next/Image with:
      - `sizes` set properly for responsive
      - `loading="lazy"` (default) + `placeholder="blur"` when blurDataUrl exists
    - Ensure cards use thumbnail sized asset, not original:
      - If you store images: create/use `thumbnailUrl` (e.g. from storage transform or pre-generated).
      - If you canâ€™t transform now: at least request smaller size via provider params (Cloudinary/imgix/etc).
    - Never load more than 1 image per card on initial grid.
    - Confirm network payload: thumbnails should be small (<100â€“200KB typical).

    E) PERFORMANCE INSTRUMENTATION (LIGHTWEIGHT)
    - Add timing logs in API route:
      - `db_ms`, `total_ms`, and `count`.
    - Add timing in server component/page:
      - measure fetch duration.
    - Only log in development OR behind an env flag `PERF_LOG=1`.

    ACCEPTANCE CRITERIA (VERIFY):
    1) Public sales page shows skeleton grid immediately (no long spinner).
    2) API returns within ~200â€“500ms locally for limit=12 (or faster than before), and payload is smaller (confirm in DevTools).
    3) Repeat reload should be faster due to cache (verify response headers include s-maxage and revalidate behavior).
    4) Network: no full-size images loaded for cards; only thumbnails.
    5) Pagination works: `nextCursor` returns and loading more appends items without blocking.

    DELIVERABLES:
    - Code changes with clear commits.
    - Update any relevant docs or comments.
    - Provide a short â€œVerification Stepsâ€ section in PR description:
      - DevTools screenshots not needed; just steps and expected numbers.

    Now implement it. Start by locating the public sales route/page and the public listings API endpoint, then apply changes Aâ€“E. Ensure TypeScript types are correct and add small helper types for cursor pagination.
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
      ### P1.1 - Performance Dashboard sales & admin
      - [x] Replace dashboard/public spinners with structure-aware skeleton loaders (composable sections)
        - Fix:
          - Add reusable skeleton primitives + section skeletons (`FilterBar`, `ListingGrid`, `KPIWidgets`, `Table` with column-accurate widths).
          - Replace protected dashboard spinner loaders with structure-aware skeletons (summary, cars table, leads table, admin sales, unpaid sales).
          - Keep business logic untouched (render-only/loading states).
        - Paths:
          - `components/ui/skeleton.tsx`
          - `components/ui/skeletons.tsx`
          - `app/(public)/[salesSlug]/loading.tsx`
          - `app/(dashboard)/dashboard/(protected)/loading.tsx`
          - `app/(dashboard)/dashboard/(protected)/cars/loading.tsx`
          - `app/(dashboard)/dashboard/(protected)/leads/loading.tsx`
          - `app/(dashboard)/dashboard/(protected)/sales/loading.tsx`
          - `app/(dashboard)/dashboard/(protected)/admin/sales-unpaid/loading.tsx`
        - Verification:
          - Navigate `/dashboard`, `/dashboard/cars`, `/dashboard/leads`, `/dashboard/sales`, `/dashboard/admin/sales-unpaid` with throttling and confirm skeletons match real layout/columns (no long spinner, minimal CLS).
          - `npm run typecheck` and `npm test`.
          You are Codex working inside the CURRENT repo/project. Implement skeleton loaders that MATCH the real page sections (structure-aware skeleton), so the UI looks identical in layout while data is loading. Do not change business logic.

          GOAL:
          - Replace long spinner with â€œsection-accurateâ€ skeletons for:
            1) Public Sales Page (listing grid)
            2) Sales Dashboard (KPIs + listings table + leads table)
            3) Admin Dashboard (KPIs + large tables)
          - Skeleton must follow the real layout: same spacing, card/table shapes, header/filter bars, and responsive breakpoints.

          RULES:
          - Skeletons must be composable: per-section (filters, KPI, table, grid).
          - Use existing design tokens/components (Tailwind/shadcn UI/etc). Do not introduce a new design system.
          - Keep content height stable to avoid layout shift (CLS). The skeleton must reserve the same space as loaded content.
          - No logic change. Only rendering/loading states.

          IMPLEMENTATION:

          A) CREATE REUSABLE SKELETON COMPONENTS
          Create components (or adapt existing ones) that mirror real UI:
          1) SkeletonFilterBar:
            - Mimic actual filter row: search input pill + 2â€“4 dropdown chips + sort + view toggle if exists.
          2) SkeletonListingCard:
            - Same card container as real listing card
            - Image area ratio matches real (e.g. 16:9 or 4:3)
            - Title line, price line, meta line(s), and badge placeholders if real card has badges.
          3) SkeletonListingGrid:
            - Uses same grid classes as real page.
            - Render 8â€“12 SkeletonListingCard depending on breakpoint (mobile fewer).
          4) SkeletonKPIWidgets:
            - Render same KPI widget grid (count matches real, e.g. 3â€“6 boxes).
          5) SkeletonTable:
            - Header row placeholders matching real columns width
            - 8â€“12 body rows, each with cell placeholders sized like real text
            - Optional first column thumbnail placeholder if table shows images.

          Use existing Skeleton primitive if available (e.g. shadcn Skeleton). If not, implement a minimal one with pulse animation.

          B) PUBLIC SALES PAGE â€” STRUCTURE-AWARE SKELETON
          - Identify actual public sales page layout sections (example):
            1) Page header (title + subtitle)
            2) Filter bar (search + dropdowns)
            3) Listing grid
            4) Pagination / â€œLoad moreâ€
          - Implement loading state:
            - Next.js App Router: add route-level loading.tsx that renders:
              - Header (real text optional) + SkeletonFilterBar + SkeletonListingGrid + SkeletonPagination
            - Ensure skeleton uses EXACT same container widths/padding as real page.
          - If list loads via Suspense: wrap listing component with <Suspense fallback={<SkeletonListingGrid/>}>.

          C) SALES DASHBOARD â€” STRUCTURE-AWARE SKELETON
          - Identify real dashboard sections:
            1) Header (page title + actions)
            2) KPI row (widgets)
            3) Listings table section (filters + table)
            4) Leads section (tabs/filters + table)
          - Implement:
            - loading.tsx renders same layout with:
              - SkeletonKPIWidgets (same count/columns)
              - SkeletonTable for listings (same columns)
              - SkeletonTable for leads (same columns)
            - If sections load independently, use multiple Suspense boundaries:
              - KPIs fallback SkeletonKPIWidgets
              - Listings fallback SkeletonTable(columns=listings)
              - Leads fallback SkeletonTable(columns=leads)

          D) ADMIN DASHBOARD â€” STRUCTURE-AWARE SKELETON
          - Same as sales but admin often has:
            - larger tables, extra filters, date range picker
          - Skeleton must mirror adminâ€™s filter row(s) + table columns.
          - If there are tabs (Users/Listings/Payments/etc), each tab gets its own skeleton that matches that tab layout.

          E) COLUMN-ACCURATE TABLE SKELETONS (IMPORTANT)
          - Do not use generic random widths. Match column widths to real table:
            - If columns are: Photo | Title | Price | Status | Updated | Actions
            - Skeleton header cells must map 1:1 and body cells must reserve similar width.
          - Implement `SkeletonTable({ columns: Array<{ key, widthClass, hasAvatar?, lines? }> })`
            - widthClass examples: "w-24", "w-40", "w-32", "w-16"
            - hasAvatar/thumbnail placeholder for first cell where applicable
            - lines for multi-line cells (title + subtitle)
          - Use the same table wrapper, padding, borders, and row height as real table.

          F) RESPONSIVE BEHAVIOR
          - Skeleton counts adjust by breakpoint:
            - Mobile: 6 cards
            - md+: 8 cards
            - lg+: 12 cards
          - Tables on mobile often become cards/stacked rowsâ€”skeleton must follow the same behavior.

          G) VERIFY (NO REGRESSION)
          - Ensure no layout shift:
            - compare loaded vs skeleton heights visually
          - Ensure skeletons render instantly and do not depend on data.
          - Ensure TypeScript types & lint/build pass.

          DELIVERABLES:
          - Reusable skeleton components
          - loading.tsx for each route (public/sales/admin) that uses structure-aware skeletons
          - Suspense boundaries per section where applicable
          - Minimal CSS/Tailwind only; no new libs required

          Now implement.
          Step 1: locate the actual public sales page + sales dashboard + admin dashboard components and copy their layout structure into skeleton components (same containers and grid/table structures).
          Step 2: add loading.tsx and per-section Suspense fallbacks.
          Step 3: verify visually in dev and confirm no CLS.
      ### P1.2 - Performance Dashboard sales & admin
        [x] - ada beberapa loader skeleton belum sesuai section real
          - Root cause: beberapa route dashboard belum punya `loading.tsx`, jadi fallback ke loader lain yang tidak sesuai layout page.
          - Fix: tambah route-level skeleton loaders untuk semua page dashboard yang sebelumnya belum punya (form + table) dan rapikan dashboard root loader.
          - Paths:
            - `app/(dashboard)/dashboard/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/promos/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/promos/new/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/promos/[id]/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/testimonials/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/testimonials/new/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/testimonials/[id]/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/profile/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/cars/new/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/cars/[id]/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/sales/[id]/plan/loading.tsx`
            - `app/(dashboard)/dashboard/(protected)/admin/sales-unpaid/[id]/loading.tsx`
          - Verification:
            - Navigasi dashboard pages di atas dengan throttling dan pastikan skeleton layout sesuai section real (minim CLS).
            - `npm run typecheck` dan `npm test`.
         ### P1.3 - Performance public sales page
         - [x] ada beberapa loader skeleton belum sesuai section real
           - Root cause: skeleton listing saat client fetch (di `SalesDealerPage`) tidak mengikuti layout `CarCard`, jadi terlihat beda/CLS.
           - Fix: gunakan skeleton grid reusable yang mengikuti struktur card asli (title/info/actions) untuk loading state listing.
           - Paths:
             - `components/public/sales-dealer-page.tsx`
             - `components/ui/skeletons.tsx`
           - Verification:
             - Buka `/{salesSlug}` dengan throttling: saat listing load, skeleton card bentuknya sama dengan card asli (image ratio, title/meta, tombol).
             - `npm run typecheck` dan `npm test`.
---

### P2 â€” Reliability & Quality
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
    - Change lead status in UI (NEW â†’ CONTACTED â†’ FOLLOW_UP â†’ DEAL â†’ LOST) and confirm no console error
    - DevTools â†’ Network: PATCH returns `200` with JSON body `{ ok: true, lead: ... }`
    - Simulate failure (invalid status / missing CSRF): response still JSON `{ error: ... }`, UI shows message, no `res.json()` crash
    - `npm run typecheck` and `npm run build` pass
---

### P3 â€” Product Improvements (UX / Clarity / Workflow)
### P3.0 â€” SEO
    You are Codex working on MobilHub (Next.js App Router). Implement SEO architecture for Sales pages WITHOUT changing existing business flow: subdomain remains the premium/professional URL users share.

    GOAL
    - Users (premium) keep accessing: https://{salesSlug}.mobilhub.id
    - SEO â€œprimary/canonicalâ€ URL is: https://mobilhub.id/sales/{salesSlugOrSeoSlug}
    - No visible UX changes for users.
    - Avoid duplicate content & consolidate ranking signals.

    REQUIREMENTS
    1) Canonical & Robots rules
    - For ALL sales pages rendered on subdomain host (e.g., andi.mobilhub.id):
      - Add `<link rel="canonical" href="https://mobilhub.id/sales/{seoSlug}" />`
      - Add `<meta name="robots" content="noindex,follow" />` (recommended) to avoid indexation of subdomains.
      - Ensure OpenGraph/Twitter tags still reflect the public brand (MobilHub) but can include sales name.

    - For path-based sales pages on main domain (mobilhub.id/sales/{seoSlug}):
      - Indexable: allow default robots (do NOT noindex)
      - Canonical should point to itself (same URL).

    2) Routing / Host-based rendering (App Router)
    - Detect host in Next.js App Router using `headers()` from `next/headers`.
    - If host matches `*.mobilhub.id` (excluding `mobilhub.id` and `www.mobilhub.id`):
      - Treat subdomain label as `salesSlug` (e.g., "andi" from andi.mobilhub.id)
      - Fetch sales profile by `salesSlug` (existing lookup logic; do NOT change business logic)
      - Render the SAME Sales page component as path route uses.

    - Ensure the existing path route `/sales/[slug]` continues working.

    3) Mapping to `seoSlug`
    - Implement a deterministic mapping from sales entity â†’ seoSlug used on the canonical URL:
      - If DB already has `seoSlug` / `publicSlug` / `username`, use it.
      - If not, generate from {name + brand + city} ONLY for canonical URL generation, but DO NOT write back to DB unless there is already a field; keep read-only if no field.
      - Prefer an existing stable slug field. Avoid breaking existing URLs.

    4) Sitemap
    - Ensure sitemap includes ONLY main-domain path URLs:
      - `https://mobilhub.id/sales/{seoSlug}`
    - Do NOT include subdomain URLs in sitemap.
    - If there is already a sitemap route, extend it. If not, create `/sitemap.xml` using Next.js route handler.

    5) Metadata implementation
    - Use `generateMetadata()` in App Router for both:
      - `/sales/[slug]`
      - `/{subdomain}` host-rendered sales route (if you implement as middleware rewrite or shared layout)
    - Metadata must include:
      - title (unique per sales)
      - description (unique per sales)
      - canonical (as described)
      - robots (as described)
      - openGraph + twitter
      - JSON-LD schema (basic)
        - type: AutoDealer (or LocalBusiness) + ContactPoint (whatsapp/phone if available)
    - Keep copy minimal & safe fallback if data missing.

    6) Middleware strategy (choose best minimal-risk)
    - Preferred: Middleware rewrites subdomain requests to a hidden internal path that uses the same page:
      - Example: request host `andi.mobilhub.id` path `/` â†’ rewrite to `/sales/andi` (or `/sales/_subdomain/andi`) without redirect.
      - BUT do NOT change what user sees in the address bar (rewrite only).
    - Make sure this does not cause the â€œCannot update Router while renderingâ€ bug; no client-side router manipulation during render.

    7) Verification checklist (must include in PR notes)
    - Visiting `andi.mobilhub.id`:
      - page loads normally
      - view-source shows canonical to `https://mobilhub.id/sales/{seoSlug}`
      - robots meta is `noindex,follow`
    - Visiting `mobilhub.id/sales/{seoSlug}`:
      - canonical self
      - indexable
    - `/sitemap.xml` contains only main-domain sales URLs.
    - No redirect loops, no 500s.
    - No hydration warnings introduced.

    CONSTRAINTS
    - Do NOT change package/business flow or UI/UX wording.
    - Do NOT require manual per-sales setup; everything auto from existing sales data.
    - Keep changes small, clean, and well-tested.
    - Use TypeScript, Next.js best practices.

    DELIVERABLES
    - Code changes implementing host-based sales rendering and metadata rules.
    - Sitemap implementation or update.
    - Short notes explaining what was done and how to test.


### P3.1
- [x] tambah favicon disemua page, baik itu dashboard, home, atau sales page dengan favicon ini
     R:\RDPA\Ryzens-hub\mobil360\public\img\favicon.png
  - Fix: set favicon globally via root layout metadata + explicit `<link rel="icon">` so it applies to home/dashboard/public routes.
  - Path: `app/layout.tsx`
  - Verification:
    - Open `/`, `/dashboard`, and `/{salesSlug}` and confirm favicon shows in browser tab.
    - `npm run typecheck` and `npm test`.
- [x] Global refactor:
    - Replace "mobil360" â†’ "mobilhub"
    - Replace "mobil360.web.id" â†’ "mobilhub.id"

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

### P3.2
- [x] Add car categories + detail tabs + share button (condition, powertrain, specs/equipments JSON, share link)
    You are working in the MobilHub repo. Implement new car categories + detail tabs + share button with minimal changes and NO breaking changes to existing logic. Keep backward compatibility for existing records (null-safe).

    GOAL
    Add:
    1) Vehicle condition: New / Used
    2) Powertrain: Gasoline / Electric
    3) Detail â€œspec cardsâ€ like the screenshots (condition, year, mileage, color, cc, transmission, passengers)
    4) Detail tabs: Seller Notes / Specifications / Equipments
    5) Share button on car detail (Web Share API + copy link fallback)
    Apply changes in:
    - Dashboard: Add Car + Edit Car forms
    - Public sales page: filters + listing card + detail page
    - Database/Prisma + API

    1) PRISMA / DB (do first)
    Find current model for car listing (e.g. Car, Listing, Inventory). Add fields:

    Enums:
    - VehicleCondition = NEW | USED
    - Powertrain = GASOLINE | ELECTRIC
    - Transmission = MANUAL | AUTOMATIC (nullable ok)

    Fields:
    - vehicleCondition: VehicleCondition (default USED for existing data)
    - powertrain: Powertrain (default GASOLINE for existing data)
    - color: String? (nullable)
    - engineCapacityCc: Int? (nullable; only relevant for GASOLINE)
    - transmission: Transmission? (nullable)
    - passengerCount: Int? (nullable)
    - sellerNotes: String? (TEXT)
    - specs: Json? (nullable)
    - equipments: Json? (nullable)

    JSON shapes (must be consistent BE/FE):
    specs: Array<{ title: string; items: Array<{ label: string; value: string }> }>
    equipments: Array<{ title: string; items: string[] }>

    Create migration + prisma generate. Ensure old records still render fine.

    2) API / SERVER
    Update create/update endpoints and DTO validation to accept new fields.
    Update public listing query to support new filters:
    - condition (NEW/USED)
    - powertrain (GASOLINE/ELECTRIC)
    Default filters = â€œAllâ€.
    Ensure responses include new fields for listing cards + detail.

    3) DASHBOARD: ADD + EDIT CAR
    Add form fields:
    A) Category:
    - Condition select: New/Used -> vehicleCondition
    - Powertrain select: Gasoline/Electric -> powertrain
    B) Spec-card fields:
    - Color
    - Engine CC (number) ONLY if powertrain=GASOLINE; if ELECTRIC then auto-clear / store null
    - Transmission select (Manual/Automatic)
    - Passenger count (number)
    C) Detail tabs content editors:
    - Seller Notes textarea (multiline)
    - Specifications editor (section-based):
      - Add Section button
      - Section: title + rows of label/value (add/remove row)
    - Equipments editor (section-based):
      - Add Section button
      - Section: title + list of items strings (add/remove item)

    Validation:
    - year: 1900..(currentYear+1) if exists
    - mileageKm >= 0 if exists
    - passengerCount 1..20 (if filled)
    - engineCapacityCc nullable; required only if you choose to enforce for GASOLINE (prefer NOT required)

    Edit page must be null-safe when specs/equipments/sellerNotes absent.

    4) PUBLIC SALES PAGE
    A) Filters:
    Add Condition + Powertrain filters to existing filter bar.
    Persist via URL search params; do NOT break existing params.
    B) Listing card:
    Show concise chips (max ~3-4) including condition/powertrain + optional color/transmission/passengers.
    C) Detail page:
    - Add a â€œSpecCardsâ€ component rendering cards like the screenshots:
      Condition, Year, Mileage, Color, CC, Transmission, Passengers (render only if value exists).
    - Add Tabs:
      1) SELLER NOTES -> sellerNotes (preserve line breaks)
      2) SPECIFICATIONS -> render sections as simple 2-col table (label/value)
      3) EQUIPMENTS -> render sections as bullet lists
    Empty state if missing.

    5) SHARE BUTTON (detail page)
    Add Share button:
    - If navigator.share exists -> use Web Share API with { title, url }
    - Else fallback: copy link to clipboard + toast â€œLink copiedâ€
    Use canonical detail URL (current route).

    6) QUALITY / NON-BREAKING REQUIREMENTS
    - Do NOT alter existing business logic, auth, permissions.
    - Avoid SSR hydration issues (no Date.now/Math.random in render).
    - Fully responsive (mobile first), match existing theme.
    - All new UI components must be null-safe.

    7) ACCEPTANCE CHECKLIST (verify)
    - Can create/edit car with new fields.
    - Existing cars still display correctly.
    - Public filters work for condition/powertrain.
    - Listing card shows new chips.
    - Detail shows spec cards + tabs; empty states work.
    - Share works: Web Share on mobile, copy fallback on desktop.
    - prisma migrate + build pass.

    After implementation, output:
    - Files changed list
    - How to test (commands + manual steps)
### P3.3
- [x] Refactor enum values: NEWâ†’BARU, USEDâ†’BEKAS, GASOLINEâ†’BENSIN, ELECTRICâ†’LISTRIK (full codebase)
  - Scope:
    - Update TypeScript types/unions/constants to use new enum values.
    - Replace string comparisons/filters/mappings across dashboard + public pages.
    - Update API request/response handling to accept/return BARU/BEKAS and BENSIN/LISTRIK.
    - Use Prisma enums (VehicleCondition, Powertrain) from `@prisma/client` where possible.
  - Requirements:
    - Keep UI labels human-friendly; stored values must match Prisma enums exactly.
    - Backward compatible: accept legacy inputs (NEW/USED/GASOLINE/ELECTRIC) and map to new values.
    - No business logic change beyond enum replacement.
  - Verification:
    - `npm run typecheck`, `npm test`, `npm run build`.
    - Search repo: no legacy enum values used outside the compatibility mapper layer.
### P3.4
- [x] Fix TS enum/type mismatches (VehicleCondition/Powertrain)
  - Fix:
    - Ensure Prisma Client enums match `prisma/schema.prisma` (BARU/BEKAS, BENSIN/LISTRIK) and regenerate client.
    - Remove string-literal unions for these fields; use Prisma types only.
    - Centralize backward-compatible parsing for legacy inputs (NEW/USED/GASOLINE/ELECTRIC).
    - Update comparisons/options to avoid raw string literals.
  - Verification:
    - `npm run prisma:generate`, `npm run typecheck`, `npm test`, `npm run build`.
### P3.5
- [x] Use Prisma enums as the only source of truth (VehicleCondition/Powertrain)
  - Fix:
    - Remove custom enum constants (e.g. `VEHICLE_CONDITION`, `POWERTRAIN`).
    - Replace comparisons with `VehicleCondition.BARU/BEKAS` and `Powertrain.BENSIN/LISTRIK`.
    - Ensure normalization/parsing helpers return Prisma enums only.
    - Ensure form state, API payloads, and UI logic use Prisma enums (labels are display-only).
  - Verification:
    - `npm run prisma:generate`, `npm run typecheck`, `npm test`, `npm run build`.

### P3.6
- [x] Implement new car detail layout (public detail page) without changing theme or removing right sidebar

    TARGET SECTION ORDER (LEFT / MAIN COLUMN):
    1) Car title: "2025 BYD Seal Sport Hatchback" (use existing car.name/year/brand/model formatting; keep typography consistent)
    2) Image listing gallery (like Mobil123 grid, NOT a slider):
      - Show a responsive photo grid:
        - Desktop: 1 big main image on the left + 4 smaller images on the right (2x2).
        - If images > 5, show "+N" overlay on the last visible tile.
        - Mobile: stacked grid (2 columns) with main image full-width on top, rest below.
      - Clicking any image opens a smooth modal (animated) showing:
        - The clicked image as main preview.
        - Below the main preview: horizontal thumbnail slider (scrollable) of all images.
        - Clicking thumbnails changes the main preview.
        - Show image metadata in modal (at minimum: "Foto X dari Y"; if data exists show caption/notes, otherwise omit).
      - Keep existing image URLs/CarImage structure. Do not break SSR/hydration:
        - Modal + slider must be Client Component.
        - Parent detail page can remain Server Component; only gallery modal logic in client.
    3) Under the image gallery, add a new â€œQuick Specs + About + Tabsâ€ section matching the attached screenshot layout:
      - Top: Quick spec cards in a 2-column grid (desktop), 1-column on mobile:
        - Kondisi (BARU/BEKAS) with modern icon
        - Tahun with icon
        - Warna with icon
        - Powertrain (BENSIN/LISTRIK) with icon
        - Transmisi with icon
        - (optional) Kilometer, Penumpang, CC if available â€” but keep layout clean and consistent
      - Below that: "Tentang mobil ini" section title, followed by description text (use existing description/sellerNotes summary if available).
      - Below that: Tabs like in screenshot:
        - Catatan Penjual
        - Spesifikasi
        - Kelengkapan
      - Reuse existing CarDetailTabs data sources (sellerNotes/specs/equipments). Ensure deterministic labels (Indonesian only) to avoid hydration mismatch.

    RIGHT SIDEBAR (IMPORTANT):
    - Keep the existing right sidebar sales info unchanged.
    - Layout: Right sidebar must align vertically with Section 3 (Quick Specs + About + Tabs). Do not move sidebar above gallery.
    - On desktop use a 2-column layout:
      - Left column: title + image gallery + section 3
      - Right column: existing sidebar card(s), sticky behavior if already present (do not change).
    - On mobile: sidebar can stay below or follow existing responsive behavior; keep current behavior.

    IMPLEMENTATION NOTES:
    - Identify current public car detail page file (app/(public)/car/[id]-[slug]/page.tsx or similar).
    - Create new components:
      - components/public/car-image-grid.tsx (server-safe wrapper; can be server component)
      - components/public/car-image-modal.tsx ("use client"; handles modal + thumbnail slider + animations)
      - components/public/car-quick-specs.tsx (spec cards with icons; can be server component if no hooks)
    - Use existing UI primitives (Card, Button, Tabs) and icon set already in repo (lucide-react if present). Choose icons:
      - Kondisi: ShieldCheck
      - Tahun: Calendar
      - Warna: Palette
      - Powertrain: Fuel / Zap (Zap for LISTRIK, Fuel for BENSIN)
      - Transmisi: Settings / Cog
      - Kilometer: Gauge
      - Penumpang: Users
      - CC: GaugeCircle
    - Do not introduce new heavy dependencies. Use existing modal/dialog component if available; otherwise implement simple portal modal with backdrop and transitions.
    - Ensure accessibility: ESC closes modal, click backdrop closes modal, focus trap if modal component already supports it.
    - Ensure no hydration errors: no window/navigator usage during SSR render; labels must not differ between server and client.

    DELIVERABLES:
    - Update car detail page layout as described.
    - Add the three components.
    - Ensure build passes and no hydration mismatch.
    - Provide a short summary of files changed and manual test steps:
      - open detail page, verify grid, click image opens modal, thumbnails work, close modal works, section 3 shows, sidebar unchanged.

### P3.7
- [x] Fix car detail page layout sizing (gallery width + horizontal quick specs scroller)

    CAR DETAIL GALLERY:
    - Keep the gallery inside the same left content container as other sections.
    - Gallery MUST respect existing left/right padding (same as title and specs).
    - Do NOT make the gallery full-viewport or edge-to-edge.
    - Gallery must fully fill the LEFT column width (no empty space on the right).
    - Ensure the image grid (1 large + 4 small images) stretches to 100% of the left column width.
    - Right sidebar remains unchanged.

    QUICK SPECS SECTION:
    - Render quick specs as a single-row horizontal list on BOTH desktop and mobile.
    - Enable horizontal scrolling:
      - Desktop: mouse / trackpad scroll
      - Mobile: finger swipe
    - Make cards more compact (smaller padding, icon size, text size).
    - Each card has a fixed/min width to encourage scrolling.
    - Use smooth scrolling and snap behavior.
    - Keep existing theme and styles.

    CONSTRAINTS:
    - Do NOT change global layout, spacing system, or sidebar.
    - Do NOT introduce full-width (100vw) sections.
    - Only adjust column sizing, flex/grid behavior, and internal spacing.

    Finish when:
    - Gallery aligns perfectly with other left-column sections.
    - No blank gap appears to the right of the gallery.
    - Quick specs show as a compact horizontal scroller on all devices.

### P3.8
- [x] Fix car detail UI: gallery full-width, desktop quick specs arrows, white sales card (public detail)

    1) Gallery image must be FULL WIDTH of the LEFT column area.
    - The gallery block should span the entire left column width (from left padding to the gutter before the sidebar).
    - Remove any max-width / centering wrapper that makes the gallery look narrower than the left column.
    - Keep page padding system consistent (do not make 100vw). Just make gallery = 100% of left column.

    2) Desktop quick specs horizontal scroller must have slider buttons.
    - Keep quick specs as horizontal scroll row.
    - On desktop only (>= lg), add left/right arrow buttons to scroll the specs container smoothly by ~1â€“2 cards per click.
    - Buttons should be small, modern, and appear only when overflow exists.
    - Mobile remains finger-swipe (no buttons needed).
    - Ensure no hydration mismatch: buttons logic in client component only.

    3) Sales card background must be WHITE.
    - The right sidebar sales card/container should have bg-white (currently looks grey/transparent).
    - Do not change its layout/content; only background color and keep existing border/shadow style.

    Acceptance:
    - Gallery fills left column width fully.
    - Desktop shows arrows for quick specs and they work.
    - Sales sidebar card is white.
    - No other layout/style changes.

### P3.9
- [x] Adjust public car detail layout (gallery full content width + sidebar starts at specs)

    Goal:
    - Make the IMAGE GALLERY span the FULL content width (both main + sidebar columns) on desktop.
    - Move the right sidebar so it DOES NOT start at the top; it must start aligned with Section 3 (Quick Specs/Tabs) only.
    - Merge the top header section (title/price/share) and the gallery into one continuous card/section (no separate blocks/gaps).

    Rules:
    1) Desktop layout structure:
      - Row A (full width): Header + Gallery (gallery spans across both columns; no sidebar shown in this row).
      - Row B (two columns): Left = Quick Specs + About + Tabs, Right = existing Sales sidebar card (unchanged content/styles).
    2) Do NOT change existing sidebar component styling/contents; only change where it is placed in layout.
    3) Keep existing container padding. â€œFull widthâ€ means full content width inside container, not 100vw.
    4) Reduce spacing between header and gallery so they feel like one section (remove extra margin/padding between them).

    Implementation hint:
    - Use a parent grid with 2 columns (main + sidebar) on lg.
    - Render the gallery wrapper with `lg:col-span-2` so it spans both columns.
    - Render the sidebar only in Row B (no sidebar in Row A).
    - Ensure responsive mobile remains stacked naturally (sidebar after main content).

    Acceptance:
    - Gallery spans across the entire content area (covers where sidebar normally sits).
    - Sidebar begins next to Quick Specs/Tabs (not next to gallery).
    - Header and gallery look like one combined section.

### P3.10
- [x] Final car detail gallery polish (landscape tiles + card padding)

    1) Image orientation:
    - Force all gallery images to LANDSCAPE ratio.
    - Prevent portrait-style tall images.
    - Use a consistent aspect ratio (e.g. 16:9 or 4:3) for all gallery tiles.
    - Images should cover the container without distortion (object-fit: cover).

    2) Gallery padding (card-like feel):
    - Add padding LEFT, RIGHT, and BOTTOM to the gallery block so it feels inside a card.
    - Top padding should align naturally with the header above (do not add extra gap at the top).
    - The gallery should visually sit inside the same card as the header (rounded corners remain consistent).

    Constraints:
    - Do NOT change gallery structure, grid layout, or sidebar behavior.
    - Do NOT affect modal image viewer.
    - Keep current layout logic intact; this is visual refinement only.

    Finish when gallery images are landscape and the gallery feels padded like a card.

### P3.11
- [x] Fix car detail gallery + mobile modal issues (apply to desktop + mobile)

  Notes:
  - Codex previously applied changes only to mobile; apply to BOTH desktop and mobile.

  A) LANDSCAPE RATIO (Desktop + Mobile)
  - Force ALL gallery tiles (main + small) to use a landscape aspect ratio on ALL breakpoints.
  - Use a consistent ratio: 16:9 (preferred) or 4:3.
  - Apply the aspect ratio on the IMAGE WRAPPER (not only the <img>), so it works in desktop grid too.
  - Images must use object-fit: cover; no portrait/tall tiles.

  B) MOBILE DETAIL PAGE LAYOUT (currently messy)
  - Ensure mobile layout is clean and stacked:
    1) Header (title/price/share)
    2) Gallery grid
    3) Quick specs horizontal row (scrollable)
    4) About + Tabs
    5) Sidebar card below (existing behavior)
  - Fix any broken spacing/overflows on mobile (no horizontal overflow except intended scrollers).

  C) MOBILE IMAGE MODAL WHITESPACE
  - When opening image modal on mobile, remove empty space around the main image.
  - Modal content should be full width, with the main image constrained by aspect ratio and centered.
  - Thumbnails slider below should be full width and horizontally scrollable.
  - Ensure no side padding causes a big blank area; use max-w-screen and w-full properly.

  Constraints:
  - Do NOT change overall desktop layout structure or sidebar component.
  - Only adjust gallery tile wrappers, responsive classes, and modal layout.
  - Keep existing animations; just fix sizing/spacing.

  Acceptance:
  - Desktop gallery tiles are landscape (no portrait main image).
  - Mobile page is not broken and has correct stacking.
  - Mobile modal has no large blank whitespace; image + thumbnails fill the modal width nicely.

### P3.12
- [x] Implement public car detail refinements + mobile slider + sidebar suggestions

  Notes:
  - Keep existing theme/layout unless explicitly changed below.

  SHARED (desktop + mobile):
  1) Status text "Tersedia" must be GREEN (theme-appropriate).
  2) Price text must NOT be blue/link-like. Use red theme color (e.g. text-red-600) and keep it non-underlined.
  3) Under car title, show: "Diperbarui pada: <date>" using car.updatedAt (format Indonesian date, deterministic to avoid hydration mismatch).
  4) Right sidebar: BELOW the existing sales contact card, add a new white card:
    Title: "Kendaraan lain dari sales ini"
    Content: list other cars from the same sales (exclude current car, limit 4â€“6).
    Each row layout:
      - left: small thumbnail image (square-ish, 56â€“72px, rounded)
      - right: car name (line-clamp 1) and below it the price (red, smaller)
    Rows should be clickable to open that car detail page.

  MOBILE ONLY:
  5) Gallery must be a slider (not the desktop grid):
    - Show 1 large main image.
    - Below it: horizontal thumbnail strip (scrollable with finger) of all images.
    - Tapping a thumbnail changes the main image.
    - Tapping the main image opens the same modal viewer (smooth) and stays clickable like desktop.
    - No broken spacing/overflow; ensure it looks clean on small screens.
  6) Move the Share button: on mobile, place it BELOW the specs/about/tabs section (not near the title).

  DESKTOP ONLY:
  7) Keep the current desktop gallery grid layout.
  8) Modal image looks pixelated/low-res:
    - Ensure Next/Image uses proper sizing: set `sizes` correctly and avoid forcing a small rendered width.
    - Use `quality={85-95}` for modal preview.
    - If the source image is small, do not upscale beyond its natural size (use `object-contain` in modal) to avoid looking â€œpecahâ€.

  IMPLEMENTATION NOTES:
  - Do not introduce heavy deps.
  - Use existing data fetching: you already have `car` and `sales`.
  - Add a query to fetch other cars by same salesId (where isAvailable=true), exclude current car.id, order by updatedAt desc.
  - Use the same Card component styling (bg-white, rounded, shadow) for the new sidebar section.
  - Avoid hydration mismatch: no client-only locale logic in server components; format date consistently.

  Finish with: build passes + describe files changed + how to test on mobile and desktop.

### P3.13
- [x] Fix mobile layout inconsistency on car detail page (screenshot 2 messy) + update skeleton loader to match real sections.

  PART A â€” MOBILE LAYOUT CONSISTENCY
  Goal:
  - On mobile, the page must NOT overflow horizontally.
  - Only intended horizontal scrollers (thumbnails strip, quick specs row) may scroll horizontally inside their own container.
  - Result must look consistently like screenshot 1 across devices.

  Tasks:
  1) Add a mobile safeguard wrapper around main content:
    - Ensure the page root/main container uses `min-w-0` and `overflow-x-hidden` on mobile.
    - Prevent any child from forcing page width wider than viewport.

  2) Fix all horizontal scrollers to not break layout:
    - Thumbnails strip: must be `w-full overflow-x-auto` and children must not exceed container.
      Use `flex` + `gap` + `shrink-0` on thumbnail items, and keep the strip inside `w-full`.
    - Quick specs row: same (`w-full overflow-x-auto min-w-0`).
    - Any â€œKendaraan lain dari sales iniâ€ list must be normal vertical list (no horizontal overflow).

  3) Ensure flex/grid parents use `min-w-0`:
    - Any parent with `display:flex` containing long text must include `min-w-0`.
    - Apply `truncate/line-clamp-1` to car name in â€œKendaraan lainâ€¦â€ list.
    - Ensure price text wraps/truncates instead of forcing width.

  4) Remove fixed widths on mobile:
    - Search for `w-[...]`, `min-w-[...]`, `max-w-[...]` in the mobile layout and only keep those inside scrollers.
    - Any fixed width outside scrollers must be replaced with `w-full`.

  Acceptance (A):
  - Mobile page looks identical/consistent across devices like screenshot 1.
  - No horizontal page scroll (except inside intended scrollers).
  - Thumbnails strip + quick specs strip remain finger-swipeable.

  PART B â€” SKELETON LOADER MUST MATCH REAL SECTIONS
  Goal:
  - Skeleton/loading UI must mirror the final layout for BOTH desktop and mobile to avoid layout jumps.

  Requirements:
  - Do NOT change data fetching or business logic; only update loading/skeleton UI.
  - Use lightweight skeletons (div blocks with animate-pulse), no new heavy deps.
  - Use the same containers/padding as real sections.

  Skeleton structure must match:
  Desktop:
  - Header block (status/title/price/updatedAt)
  - Gallery block (same grid proportions)
  - Left Section 3 (quick specs row + about + tabs placeholders)
  - Right sidebar skeleton card(s) + â€œKendaraan lainâ€¦â€ skeleton list
  Mobile:
  - Header block
  - Mobile gallery slider skeleton (1 big image + thumbnail strip)
  - Quick specs horizontal row skeleton (scroll-like)
  - About + tabs skeleton
  - Sales card skeleton + â€œKendaraan lainâ€¦â€ skeleton list

  Acceptance (B):
  - While loading, skeleton looks like the final page sections (no generic unrelated blocks).
  - Minimal layout shift when data loads.
  - No hydration mismatch caused by skeleton.

  Finish:
  - Verify visually on mobile and desktop.
  - Ensure no horizontal overflow on mobile.
  - Ensure skeleton matches the final layout.

### P3.14
- [x] Fix mobile car detail responsiveness (zero horizontal overflow)

  Requirements (MOBILE):
  - No horizontal page scroll at all.
  - Content must fit viewport width (w-full) and stack cleanly.
  - Only intended scrollers (gallery thumbnails, quick specs row) may scroll horizontally INSIDE their containers.
  - Everything else must wrap/truncate and never force width.

  Do this:
  1) Find the real overflow sources:
    - Inspect all main wrappers/components used on the mobile detail page (header, gallery, thumbs strip, quick specs scroller, tabs, sales card, â€œKendaraan lainâ€¦â€ list, modal).
    - Remove any `w-screen`, `min-w-*`, `max-w-*`, fixed widths, or negative margins that affect mobile layout outside intended scrollers.
    - Ensure every flex/grid parent that contains long text has `min-w-0`.

  2) Lock responsive layout:
    - Mobile: single column (stack). No desktop grid columns active on small screens.
    - Ensure desktop grid classes are gated behind `lg:` only.
    - Prevent any element from staying in 2-column layout on mobile.

  3) Fix â€œKendaraan lainâ€¦â€ rows:
    - Row container: `flex gap-3 min-w-0 w-full`
    - Text container: `min-w-0`
    - Name: `truncate` or `line-clamp-1`
    - Price: `truncate` if needed

  4) Fix gallery + thumbnail scrollers:
    - Main image: `w-full` + consistent aspect ratio, no fixed width.
    - Thumbs: `flex w-full overflow-x-auto gap-2`, items `shrink-0`.
    - Add `overscroll-x-contain` and `touch-pan-x` so finger swipe works and doesnâ€™t fight page scroll.

  5) Fix modal mobile whitespace:
    - Modal content `w-full max-w-none`.
    - Image container `w-full aspect-video` and use `object-contain` for modal to avoid awkward empty side space.
    - Thumbs strip full width.

  6) Add a dev-only quick check:
    - Temporarily add an outline or console warning to detect overflow (e.g., scan for elements with scrollWidth > clientWidth on mobile) and fix those elements.
    - Remove the dev-only code after identifying/fixing overflow.

  Acceptance:
  - On mobile, there is zero horizontal scroll.
  - Layout is clean and consistent on multiple viewport widths.
  - Only thumbnails/specs scrollers scroll horizontally with finger.
  - No layout shift issues.

### P3.15
- [x] Fix mobile non-responsive width issue on car detail page (cards ~930px wide on mobile)

  Do this:
  1) Ensure the main layout grid is SINGLE COLUMN on mobile:
  - Parent grid must be `grid grid-cols-1` by default, and only switch to desktop columns at `lg:` (e.g. `lg:grid-cols-[1fr_360px]`).
  - Do NOT apply desktop grid template without `lg:`.

  2) Remove any fixed width/min-width causing 930px on mobile:
  - Search in the car detail page and its wrapper components for `w-[`, `min-w-[`, `max-w-[`, `w-screen`, `min-w-screen`, or inline styles setting width.
  - Those wrappers (`overflow-hidden rounded-2xl...` gallery card and the `space-y-6...` content card) must be `w-full max-w-full` on mobile.
  - If any `min-w-*` is needed, keep it ONLY inside intended horizontal scrollers, not on page cards.

  3) Add `min-w-0` to grid/flex parents:
  - Apply `min-w-0` to the container, the grid, and each grid column wrapper so children can shrink.
  - Ensure both problematic wrappers include `min-w-0 w-full`.

  Acceptance:
  - In mobile viewport, those wrappers compute to ~100% viewport width (no 930px).
  - No horizontal page scroll.
  - Desktop layout unchanged.

### P3.16
- [x] Fix car detail skeleton loader to match responsive layout

Problem:
- Real page is now responsive, but skeleton is still wide/broken on mobile.

Requirements:
1) Skeleton must reuse the SAME outer wrappers and layout classes as the real page:
   - Default mobile: `grid-cols-1 w-full max-w-full min-w-0`
   - Desktop only: `lg:grid-cols-[1fr_360px]` (or the exact template used in real page)
   - Ensure no desktop grid/template is applied without `lg:`.

2) Remove any fixed width/min-width in skeleton:
   - No `w-[...]`, `min-w-[...]`, `w-screen`, or computed widths > viewport on mobile.
   - Add `min-w-0` on all skeleton wrappers, same as real layout.

3) Skeleton structure matches real sections:
   - Row A full width (header + gallery skeleton) span 2 cols on desktop, stack on mobile.
   - Row B two columns on desktop (left content skeleton + right sidebar skeleton), stack on mobile.

Acceptance:
- In mobile viewport, skeleton elements compute to ~100% width (no overflow).
- No horizontal scroll during loading.
- Desktop skeleton unchanged and aligned.

### P3.17
- [x] Reduce border radius on car listing + gallery images (images only)

Requirements:
- Make image border radius more subtle (less rounded).
- Apply to:
  - image car in sales public page
  - Main gallery image
  - Gallery thumbnail images
  - Mobile gallery slider images
- Keep card/container border radius as-is.
- Do NOT affect modal layout, grid, or responsiveness.

Implementation hint:
- Replace large radius (e.g. rounded-2xl / rounded-xl) with smaller one (e.g. rounded-lg or rounded-md) on image elements only.

Finish when images look cleaner and less pill-shaped, while cards remain rounded.

### P3.18
- [x] Fix desktop gallery alignment (main image bottom aligns with thumbnails grid)

  In CarDetailGallery component:
  - Use parent grid: `lg:grid lg:grid-cols-[2fr_1fr] lg:items-stretch gap-3`
  - Left(main) wrapper must be able to stretch height on desktop:
    - keep mobile aspect: `aspect-[16/9]`
    - on desktop disable aspect + stretch: `lg:aspect-auto lg:h-full`
    - img: `h-full w-full object-cover`
  - Right(thumbnails) column must match left height:
    - wrapper: `h-full grid grid-rows-2 gap-3`
    - each row: `grid grid-cols-2 gap-3`
    - each thumb button/wrapper: `h-full overflow-hidden rounded-2xl`
    - thumb img: `h-full w-full object-cover`

  Do not change logic/data, only layout classes/structure. Ensure no horizontal overflow.

### P3.19
- [x] Keep gallery landscape while aligning thumbs (desktop)
  Goal: keep main image landscape (aspect ratio) BUT make bottom of main image align with bottom of right thumbs on desktop.

  In CarDetailGallery:
  - Create a single HEIGHT SOURCE using a landscape aspect wrapper around BOTH columns:
    Outer wrapper: `relative w-full overflow-hidden lg:rounded-2xl aspect-[16/9]` (or your current landscape aspect)
  - Put the 2-col layout inside as an overlay that fills this aspect box:
    Inner grid: `absolute inset-0 grid gap-3 lg:grid-cols-[2fr_1fr]`
  - Main image tile: `relative h-full w-full overflow-hidden rounded-2xl bg-muted`
    img: `h-full w-full object-cover`
  - Right thumbs column: `grid h-full grid-rows-2 gap-3`
    each row: `grid h-full grid-cols-2 gap-3`
    each thumb: `relative h-full w-full overflow-hidden rounded-2xl bg-muted`
    thumb img: `h-full w-full object-cover`
  - Do NOT render empty placeholder boxes when thumbs < 4 (hide missing slots).

  Only adjust layout/classes/render of empty slots; donâ€™t change data logic.

### P3.20
- [x] Fix desktop gallery flex alignment (landscape + aligned thumbs)
Fix desktop gallery: KEEP main image landscape (16/9) and make right thumbs column bottom align with main image bottom (no fixed height).

Change desktop layout to FLEX (not grid):
- Parent:
  `class="flex flex-col gap-3 lg:flex-row lg:items-stretch"`
- Left (main) column:
  wrapper: `class="lg:flex-[2] w-full overflow-hidden rounded-2xl bg-muted aspect-[16/9]"`
  img: `class="h-full w-full object-cover"`
- Right (thumbs) column must stretch same height as left (flex does this):
  wrapper: `class="lg:flex-1 w-full flex flex-col gap-3 lg:h-auto"`
  two rows: `class="flex-1 flex gap-3"`
  each thumb card/button: `class="flex-1 h-full overflow-hidden rounded-2xl bg-muted"`
  thumb img: `class="h-full w-full object-cover"`
- If thumbs < 4, do NOT render empty placeholder boxes (hide missing slots).

Do not change data logic, only layout/classes.

### P3.21
- [x] Desktop gallery tweak (smaller main + landscape thumbs)
  Desktop gallery tweak (NO logic changes):
  1) Main image is too big on desktop â†’ reduce its visual height while staying landscape.
  2) 4 thumbnails must be LANDSCAPE too (same aspect).
  3) Reduce border radius (not too rounded).

  In CarDetailGallery:
  - Use desktop flex row:
    Parent: `flex flex-col gap-3 lg:flex-row lg:items-start`

  - Main image tile:
    Keep mobile: `aspect-[16/9] w-full`
    On desktop: set width + cap height:
      wrapper classes: `lg:w-[68%] lg:max-w-[900px] lg:aspect-[16/9] lg:max-h-[420px]`
      also ensure wrapper is `overflow-hidden rounded-xl bg-muted`
    img: `h-full w-full object-cover`

  - Thumbs column:
    wrapper: `lg:w-[32%] flex flex-col gap-3`
    Make a 2x2 grid with LANDSCAPE tiles:
      `grid grid-cols-2 gap-3`
    Each thumb card/button:
      `overflow-hidden rounded-xl bg-muted aspect-[16/9]` (IMPORTANT: landscape aspect)
    thumb img: `h-full w-full object-cover`

  - Replace any current thumb sizing that causes portrait (e.g. fixed heights or h-full without aspect).
  - If thumbs < 4: render only existing thumbs (no empty grey placeholder).

  Radius: use `rounded-xl` on desktop (keep rounded-2xl on mobile ok if desired).

### P3.22
- [x] Make desktop gallery 100% landscape (16:9)
  MAKE DESKTOP GALLERY 100% LANDSCAPE.

  Rules (must follow):
  - Main tile AND every thumbnail tile MUST be landscape 16:9.
  - Enforce with wrapper class `aspect-video` (or `aspect-[16/9]`).
  - Inside each wrapper, the image MUST be `w-full h-full object-cover`.
  - If using next/image, MUST use `fill` + parent `relative` + `sizes` + `className="object-cover"`.

  Implementation:
  1) Desktop layout:
    Parent: `className="flex flex-col gap-3 lg:flex-row"`

  2) LEFT (main) â€” LANDSCAPE:
    Wrapper: `className="relative w-full overflow-hidden rounded-xl bg-muted aspect-video lg:flex-[2]"`
    Image:
    - next/image: `<Image fill ... className="object-cover" sizes="(min-width:1024px) 66vw, 100vw" />`
    - img tag: `<img className="w-full h-full object-cover" />`

  3) RIGHT (thumbs) â€” 2x2, ALL LANDSCAPE:
    Column: `className="lg:flex-1 w-full"`
    Grid: `className="grid grid-cols-2 gap-3 h-full"`
    Each thumb button/card wrapper:
      `className="relative w-full overflow-hidden rounded-xl bg-muted aspect-video"`
    Thumb image inside wrapper MUST fill:
    - next/image: `<Image fill ... className="object-cover" sizes="(min-width:1024px) 17vw, 50vw" />`
    - img tag: `<img className="w-full h-full object-cover" />`

  4) Remove/replace any of these from main/thumb tiles:
    - `h-auto`, `object-contain`, `aspect-auto`, fixed heights on images, `layout="responsive"` without controlled wrapper,
      or wrappers that depend on image natural size.
    - Do NOT render empty placeholder boxes when thumbs < 4 (only render existing thumbs).

  No data/logic changes. Only markup/classes for layout + image rendering.

### P3.23
- [x] Fix desktop gallery ratio 1:1 + stretch
Fix desktop gallery: keep ALL tiles LANDSCAPE (aspect-video) + make bottoms aligned + make main not oversized.
DO NOT change logic/data, only classes.

In the desktop gallery wrapper:
- Change column ratio from 2:1 to 1:1.
Current:
  main: `lg:flex-[2]`
  right: (default)
Replace with:
  main button: add `lg:flex-1` and REMOVE `lg:flex-[2]`
  right column wrapper: add `lg:flex-1`

Also ensure parent stretches:
- On the desktop parent flex row add: `lg:items-stretch`
- Ensure right column wrapper has: `h-full`

Keep thumbs as they are (each thumb stays `aspect-video` + `w-full h-full object-cover`).
Optional: reduce radius on desktop:
- replace `rounded-xl` -> `rounded-lg` for main + thumbs (desktop only via `lg:rounded-lg`).

### P3.A1
- [x] Align mobile skeleton with real UI
    Mobile skeleton must match REAL mobile UI section-by-section (same spacing, sizing, and order). Do not change data logic, only skeleton markup/classes.

    In CarDetail page (mobile):
    1) Identify the real sections order (title/status, price, updatedAt, gallery, quick specs scroller, tabs, seller card, etc).
    2) Update Skeleton component to mirror the same DOM structure & Tailwind classes as the real UI:
      - Use the same wrappers: px, gap, rounded, borders, grid/flex directions, min-w-0.
      - Replace real content with skeleton blocks (`div` with `animate-pulse bg-slate-200/70` etc) BUT keep the same element sizes:
        * Title: 2 lines (h-6 w-[70%], h-6 w-[45%])
        * Price: h-5 w-[55%]
        * Meta date: h-4 w-[40%]
        * Main gallery: `aspect-video w-full rounded-xl`
        * Thumb strip (if exists in real mobile): row of 5 squares `h-16 w-16 rounded-lg` inside `overflow-x-auto`
        * Quick specs row: same count, each chip same height as real (e.g. h-10) and use `overflow-x-auto`
        * Tabs: same number + same height (e.g. h-9)
        * Section content blocks: match padding and min heights of real sections.

    3) Ensure skeleton uses `w-full min-w-0 overflow-x-hidden` on the root to prevent horizontal overflow.

    Acceptance:
    - When switching from skeleton â†’ loaded UI, no layout shift (CLS minimal).
    - Mobile skeleton visually looks like the final page silhouette.

### P3.A2
  - [x] Done
Form Mobil (create + edit):
1) Default field "kondisi" = "Baru" untuk create.
   - Jika edit: gunakan value dari data existing (jangan override).
2) Field "transmisi" hanya 2 opsi: "Automatic" dan "Manual".
   - Hapus opsi "-" / "strip" / empty option.
   - Validasi: transmisi wajib salah satu dari 2 opsi itu.

No change to business logic selain default value + opsi dropdown.

### P3.A3
Track WhatsApp leads for ALL WhatsApp entrypoints:
- car detail "Chat WhatsApp"
- sales card/button (any listing card CTA)
- floating WhatsApp button
- any other wa.me / api.whatsapp.com links in sales/public pages

Goal: every WA click logs a lead event -> dashboard.

Backend:
- Create single endpoint POST /api/leads/whatsapp-click
  body: { salesId, carId?: string|null, entrypoint: "CAR_DETAIL"|"CARD_CTA"|"FLOATING_WA"|"HEADER_WA"|string, pagePath?:string }
  Server enrich: userAgent, referrer, sessionId cookie (create if missing), timestamp.
  Dedupe within 24h for same (salesId, carId, entrypoint, sessionId). If exists: lastClickedAt=now, clickCount++ else create.

Frontend:
1) Create reusable helper:
   `trackWhatsAppClick({ salesId, carId, entrypoint, waUrl })`
   - fire fetch('/api/leads/whatsapp-click', {method:'POST', keepalive:true, headers..., body: JSON.stringify(...)})
   - then navigate to waUrl (location.href) OR window.open if you currently do that.
   - keep the original <a href={waUrl}> for no-JS fallback.
   - Do NOT block navigation if tracking fails.

2) Refactor all WA buttons to use this helper:
   - Car detail button -> entrypoint="CAR_DETAIL" + carId
   - Listing card WA button -> entrypoint="CARD_CTA" + carId (if card represents a car)
   - Floating WA button -> entrypoint="FLOATING_WA" + carId=null
   - Sales profile card WA -> entrypoint="SALES_CARD" + carId=null

Dashboard:
- Add filter/group by entrypoint + carId(optional)
- Show: entrypoint, car title (if carId), clickCount, firstSeen, lastSeen, pagePath/referrer.

Constraints:
- No change to existing business logic except adding lead logging.
- Must not introduce horizontal overflow or layout shifts.

### P3.A4 - WHATSAPP CLICK
Implement API endpoint to log WhatsApp click leads with DEDUPE (UPSERT). Next.js 16 App Router.

Target: POST /api/leads/whatsapp-click
- Create/ensure session cookie `mh_sid` (UUID) with Max-Age 7 days (httpOnly, sameSite=lax, secure in prod, path=/).
- Request JSON body:
  { salesId: string, carId?: string|null, entrypoint: string, pagePath?: string|null, waUrl?: string|null }
- Server enrich:
  referrer = request.headers.get('referer')
  userAgent = request.headers.get('user-agent')
- Validate: salesId + entrypoint required. Normalize carId to null if empty string.
- DB table (already exists): whatsapp_click
  columns: sales_id, car_id, entrypoint, page_path, referrer, user_agent, session_id, click_count,
           first_clicked_at, last_clicked_at, created_at
  unique index: (sales_id, car_id, entrypoint, session_id)

UPSERT logic (atomic):
INSERT INTO whatsapp_click (
  sales_id, car_id, entrypoint, page_path, referrer, user_agent, session_id,
  click_count, first_clicked_at, last_clicked_at
) VALUES (
  $1,$2,$3,$4,$5,$6,$7, 1, now(), now()
)
ON CONFLICT (sales_id, car_id, entrypoint, session_id)
DO UPDATE SET
  click_count = whatsapp_click.click_count + 1,
  last_clicked_at = now()
RETURNING id, click_count, first_clicked_at, last_clicked_at;

Return JSON: { ok: true, id, clickCount, firstClickedAt, lastClickedAt, sessionId }
- MUST be fast; no external calls.
- Handle errors: return 400 for invalid body, 500 otherwise.
- Do not change any existing business logic.

Implementation notes:
- Use existing DB client in repo (Prisma/sql/pg). If Prisma exists, use prisma.$executeRaw + prisma.$queryRaw (parameterized) OR the repoâ€™s SQL helper; DO NOT use string interpolation.
- Add small helper getOrSetSessionId(request, responseCookies) used by this route only.

Files:
- app/api/leads/whatsapp-click/route.ts (or equivalent)
- any small util if needed.

### P3.A5 - WHATSAPP CLICK
Fix Prisma $queryRaw Postgres error: "operator does not exist: text = bigint" in LeadsPage.

Cause: whatsapp_click.sales_id (text) compared with a bigint/number (salesId) in raw SQL.

Do:
1) Ensure salesId used in query is a STRING:
   - If salesId comes from session/user id and is number/bigint, convert: String(salesId).
   - Same for carId if needed.

2) In all prisma.$queryRaw for whatsapp_click, explicitly cast parameter to text OR cast column:
   Preferred: cast the param:
     WHERE sales_id = ${String(salesId)}::text
   or:
     WHERE sales_id = CAST(${String(salesId)} AS text)

3) If you join to cars and cars.id is bigint while whatsapp_click.car_id is text, cast consistently:
   - Either store car_id as text always and compare with CAST(cars.id AS text)
   - Or cast whatsapp_click.car_id::bigint when joining (only if always numeric)

Update LeadsPage queries accordingly; no other logic changes.

### P3.A6 - WHATSAPP CLICK
  Update ALL WhatsApp buttons/links on PUBLIC sales pages to open in a new tab.

  Requirements:
  - WhatsApp must open in new tab/window (`target="_blank"`).
  - Tracking (POST /api/leads/whatsapp-click) MUST still run before opening WhatsApp.
  - Do NOT break no-JS fallback.

  Implementation:
  1) For anchor-based WA CTA:
    - Ensure <a> has:
      target="_blank"
      rel="noopener noreferrer"
      href={waUrl}

  2) In the shared WhatsApp tracking helper:
    - On click:
      a) fire fetch('/api/leads/whatsapp-click', { method:'POST', keepalive:true })
      b) then open WhatsApp using:
          window.open(waUrl, '_blank', 'noopener,noreferrer')
    - If window.open is blocked or fails, let default anchor behavior handle it.

  3) Do NOT use location.href for public sales pages (keep user on site).
  4) Do NOT await the fetch; tracking must be fire-and-forget.

  Applies to:
  - Car detail WA button
  - Listing card WA button
  - Floating WA button
  - Sales profile/card WA button
  - Any wa.me / api.whatsapp.com CTA on public sales pages

  No changes to business logic or UI layout.

### P3.B1 - EXPORT LEADS TO EXCEL
  Implement Excel export for WhatsApp leads with AUTH REQUIRED (Codex must read existing auth pattern in repo; do NOT invent new auth).

  Task:
  - Add GET /api/leads/whatsapp-export (Next.js 16 App Router).
  - Endpoint MUST require auth using the repoâ€™s existing auth helpers/middleware (read the codebase and reuse).
    - Sales role: export ONLY their own sales_id (derive from session/token), ignore any salesId param.
    - Admin role: may export any sales_id if filter exists (optional).
    - If unauthenticated: return 401.
    - If unauthorized: return 403.

  Query params:
  - from=YYYY-MM-DD (optional), to=YYYY-MM-DD (optional), entrypoint=... (optional)
  - default window: last 30 days by last_clicked_at.

  DB:
  - Table: whatsapp_click (lowercase).
  - Select: id, sales_id, car_id, entrypoint, page_path, referrer, user_agent, session_id,
            click_count, first_clicked_at, last_clicked_at, created_at
  - Order: last_clicked_at DESC
  - If joining cars and cars.id is bigint, join safely:
    LEFT JOIN cars c ON c.id::text = wc.car_id
    Include car_title if available.

  Excel:
  - Generate .xlsx server-side using ExcelJS (add dependency if missing).
  - Sheet "Leads": raw rows + derived column lead_status:
    Hot (click_count>=3), Warm (=2), New (else).
    Freeze header row, bold headers, autofilter.
  - Sheet "Summary":
    - counts by lead_status
    - totals by entrypoint (SUM(click_count), COUNT(rows))
    - top 10 cars by SUM(click_count)
  - Return as download:
    Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
    Content-Disposition: attachment; filename="whatsapp-leads-YYYYMMDD.xlsx"

  UI:
  - Add "Export Excel" button/link on LeadsPage pointing to /api/leads/whatsapp-export with current filters in querystring.

  Constraints:
  - Do not change lead tracking logic.
  - Use parameterized queries (no string interpolation).
  - MUST follow existing code style and auth flow in this repo.

### P3.B2 - EXPORT LEADS TO EXCEL
  Implement Export Excel with a lightweight dropdown selector (no modal).

  UI (Leads page header):
  - Replace single "Export Excel" button with a dropdown button labeled "Export".
  - Dropdown options (single click = direct download):
    â€¢ Harian   â†’ groupBy=day (DEFAULT)
    â€¢ Mingguan â†’ groupBy=week
    â€¢ Bulanan  â†’ groupBy=month
    â€¢ Tahunan  â†’ groupBy=year

  Behavior:
  - Clicking an option navigates to:
    /api/leads/export?groupBy=<value>&from=...&to=...
  - Immediately triggers Excel download (no confirm dialog).
  - Keep existing filters (from/to) in querystring.

  Layout:
  - Button group is placed to the RIGHT of the Leads title/subtitle header.
  - Desktop: aligned right; Mobile: stacked below title.
  - Use existing button/dropdown components in repo (read codebase, do not invent).

  Constraints:
  - Do NOT change export endpoint logic.
  - Do NOT change Summary content/order in Excel.
  - No modal, no extra steps.
  - Keep default action (Harian) obvious.

  Accessibility:
  - Keyboard navigable dropdown.
  - aria-labels where applicable.

### P3.B3 - EXPORT LEADS TO EXCEL
Fix Leads Excel export missing phone/email fields.

In /api/leads/export:
1) Ensure Leads fetch includes all columns shown in Leads table UI:
   Lead: id, salesId, name, phone, email, city, carInterest, message, source, status, lastContactedAt, createdAt

If current code uses `select`, update it to include phone/email/etc OR remove select and map explicitly.
Example:
const leads = await prisma.lead.findMany({
  where: { salesId, createdAt: { gte: fromDate, lte: toDateEnd } },
  orderBy: { createdAt: 'desc' },
  select: {
    id: true,
    salesId: true,
    name: true,
    phone: true,
    email: true,
    city: true,
    carInterest: true,
    message: true,
    source: true,
    status: true,
    lastContactedAt: true,
    createdAt: true,
  }
});

2) Ensure Excel row mapping uses correct keys:
   row = {
     id: lead.id,
     salesId: lead.salesId,
     name: lead.name,
     phone: lead.phone,
     email: lead.email ?? "",
     city: lead.city ?? "",
     carInterest: lead.carInterest ?? "",
     message: lead.message ?? "",
     source: lead.source,
     status: lead.status,
     lastContactedAt: lead.lastContactedAt ?? "",
     createdAt: lead.createdAt,
   }

3) Make sure date filter for Leads uses Lead.createdAt (NOT lastContactedAt, NOT WhatsApp last_clicked_at).
4) Confirm sheet "Leads" columns headers include Phone/Email etc and match the mapping order.

Do not change Summary blocks; only fix Leads sheet data completeness.

### P3.C1 - Bugs
Fix missing logo + favicon after enabling wildcard subdomain + middleware rewrites.

Symptoms:
- <img src="/img/logo-gradation-mobilhub.png"> not loading
- favicon not showing on root + subdomains

Goal:
- Static assets in /public (e.g. /img/*, /favicon.ico, /icons/*, /manifest*) must resolve correctly on BOTH:
  mobilhub.id and {slug}.mobilhub.id
- Middleware must NOT rewrite static asset requests.

Tasks:
1) Update middleware.ts:
   - Add early returns (NextResponse.next()) for:
     a) Next internals: pathname startsWith "/_next" or "/api"
     b) common public files: "/favicon.ico", "/robots.txt", "/sitemap.xml", "/site.webmanifest", "/manifest.json"
     c) any request that looks like a file (has extension):
        if (/\.[a-zA-Z0-9]+$/.test(pathname)) return NextResponse.next();
     d) assets folders:
        if pathname startsWith "/img" or "/icons" or "/assets" (match your repo folders) -> NextResponse.next()

   - Ensure only tenant page routes are rewritten, not assets.

2) Verify file locations:
   - logo must be at /public/img/logo-gradation-mobilhub.png (case-sensitive)
   - favicon must exist at /public/favicon.ico (or whatever path used)
   - Fix any casing mismatches in filenames and references.

3) Ensure head tags are absolute-path safe:
   - In app layout/head, set:
     <link rel="icon" href="/favicon.ico" sizes="any" />
     (and apple-touch/icon links if used) using leading slash paths.
   - If using Next metadata icons, ensure it points to /favicon.ico in /public.

Acceptance:
- Opening https://mobilhub.id and https://<anyslug>.mobilhub.id shows logo image (200) and favicon loads (200).
- Network tab: requests to /img/... and /favicon.ico are NOT rewritten to /sales/... paths.
- No changes to business logic beyond middleware/static assets handling.

### P3.C2 - Bugs
  Implement SECURE account activation & password management for Sales users.
  This replaces old logic that showed/generated passwords directly.

  GOALS:
  - Admin can invite Sales via email/link.
  - Sales sets their OWN password via invite link.
  - Admin CANNOT see or retrieve Sales passwords.
  - Passwords are NEVER stored or exposed in plaintext.
  - Flow must be secure, single-use, and scalable.

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  1) DATA MODEL (use existing if already present)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Ensure there is a table/model for invite tokens, e.g.:

  InviteToken:
  - id
  - token (unique, random, unguessable)
  - userId (Sales user)
  - expiresAt (DateTime)
  - usedAt (DateTime | null)
  - createdAt

  Rules:
  - Token is single-use.
  - Token expires (use existing expiry logic if present).

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  2) ADMIN FLOW (INVITE SALES)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  When admin activates or invites a Sales account:
  - DO NOT generate or show password.
  - Generate an invite token.
  - Store token with expiry.
  - Send invite link to Sales:
    /dashboard/invite?token=XXXX

  Admin UI:
  - Show message:
    "Akun diaktifkan. Kirim tautan ini ke sales untuk membuat password."
  - Show email login (readonly).
  - Admin actions allowed:
    - Resend invite (invalidate old token, generate new).
    - Send reset password link.

  Admin MUST NOT:
  - See Sales password.
  - Set Sales password directly (unless optional force-reset flow is explicitly implemented).

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  3) INVITE PAGE (/dashboard/invite)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Page behavior:
  - Read token from query string.
  - Validate token SERVER-SIDE:
    - exists
    - not expired
    - not used

  If token INVALID:
  - Show error message:
    "Tautan tidak valid atau sudah kedaluwarsa."

  If token VALID:
  - Fetch invited Sales user.
  - Render CREATE PASSWORD form:
    - Email (readonly)
    - Password
    - Confirm Password
  - Basic validation:
    - min length (use existing rules)
    - password === confirm password

  UI:
  - Centered card
  - Clear title: "Buat Password"
  - Simple instructions
  - Loading & error states

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  4) ACCEPT INVITE API
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Create POST /api/auth/accept-invite

  Payload:
  - token
  - password

  Logic:
  - Validate token again (defensive).
  - Hash password using existing auth utility (bcrypt/argon2).
  - Update user.password with hash.
  - Mark invite token as used (usedAt = now).
  - Optionally set user.status = ACTIVE.
  - DO NOT return password.
  - Return success.

  On success:
  - Client redirects to /login
  - Show toast/message:
    "Akun berhasil diaktifkan. Silakan login."

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  5) RESET PASSWORD FLOW (ADMIN & USER)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Admin capabilities:
  - Button: "Kirim reset password"
  - Generates reset token (reuse invite/reset mechanism if possible).
  - Sends reset link to Sales email.

  Reset page behavior:
  - Similar to invite page:
    - validate token
    - show set new password form
    - invalidate token after use

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  6) SECURITY RULES (MUST ENFORCE)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  - Passwords are stored HASHED only.
  - No API/UI/log may expose passwords.
  - Admin cannot view or retrieve passwords.
  - Tokens are:
    - random
    - single-use
    - time-limited
  - Email field is readonly on invite/reset pages.
  - All token validations are server-side.

  Reject any implementation that:
  - Shows password to admin or user in plaintext.
  - Sends password via email/WhatsApp.
  - Allows token reuse.

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  7) OPTIONAL (NICE TO HAVE, NOT REQUIRED)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  - Account status badge for admin:
    Invited / Active / Reset Pending
  - Button: "Resend Invite"
  - Auto-login after password creation (optional).

  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  8) CONSTRAINTS
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  - Follow existing auth/session patterns in repo.
  - Reuse existing UI components/styles.
  - Do NOT change unrelated business logic.
  - Do NOT introduce new auth systems.

  This is the FINAL source of truth for account activation & password security.

### P3.C3 - Bugs
Remove the remaining global spinner loader on public sales pages (e.g. /[slug]) and rely on skeleton ONLY.

Goal:
- No circular spinner + â€œMemuatâ€¦â€ should ever appear on public sales pages.
- Only skeleton placeholders are allowed during loading.

Do:
1) Search and remove/replace ALL occurrences of the spinner loader UI:
   - text: "Memuat..." / "Memuatâ€¦"
   - role="status"
   - class containing "animate-spin"
2) Check App Router loading files:
   - app/**/loading.tsx (especially public sales routes like app/(public)/[slug]/loading.tsx or app/sales/[slug]/loading.tsx)
   - If they render spinner, either delete the file or replace content with the existing skeleton component for that page.
3) Check Suspense fallbacks:
   - Replace any <Suspense fallback={<Spinner/>}> with fallback={null} OR fallback={<Skeleton.../>}.
4) Ensure no early-return blocking UI:
   - Remove patterns like `if (isLoading) return <Spinner />` on public sales pages.
   - Instead render skeleton inside the normal layout while data is pending.

Acceptance:
- Opening /dicky on slow network shows skeleton sections, no spinner, no â€œMemuatâ€¦â€.
- No changes to business logic, only loading UI.

### P3.C4 - Bugs Skeleton tidak langsung tampil saat load page sales
Fix blank white screen (2-3s) when navigating to public sales page; skeleton must render immediately.

Observation:
- Car detail page shows skeleton instantly.
- Sales page shows blank white before content appears.

Tasks:
1) Ensure the sales public route has App Router loading boundary:
   - Add/Update loading.tsx under the exact sales route segment (e.g. app/(public)/[slug]/loading.tsx OR app/sales/[slug]/loading.tsx depending on repo routing).
   - loading.tsx MUST render the existing SalesPageSkeleton (same layout as real sections). No spinner.

2) Remove any "return null" / blank gating while data loads:
   - Search sales page components for patterns:
     if (!data) return null;
     if (isLoading) return null;
     {data && <...>}
   - Replace with rendering skeleton components while data is undefined/loading.

3) Check Suspense usage on sales page:
   - If wrapped in <Suspense fallback={null}>, replace fallback with <SalesPageSkeleton />.

Acceptance:
- Navigating to /{slug} shows skeleton immediately (no white blank).
- No spinner usage.
- No business logic changes, only loading UI boundaries.

### P3.C5 - Bugs reset filter + tuning performance
  Fix filtering bugs + performance on car listing filters.

  BUG 1 (state reset):
  - Repro: select brand=Honda, then fuel=Bensin â†’ brand resets to ALL.
  - Cause likely: setFilters(newObj) replacing entire state, or query param builder overwriting missing keys.

  Fix:
  1) Ensure filter state updates are MERGE, not replace.
    - Use a single source of truth object, e.g. filters = { brand, fuel, transmission, ... }
    - Update with functional setState:
      setFilters(prev => ({ ...prev, fuel: nextFuel }))
      setFilters(prev => ({ ...prev, brand: nextBrand }))
  2) When syncing to URL/searchParams, preserve existing params:
    - Build nextParams from current params, then set only changed key.
    - Do not drop other keys.

  BUG 2 (slow toggling):
  - Even with 2 items, changing filters feels slow.

  Tune:
  3) Avoid unnecessary refetch:
    - If data is already loaded and filters are client-side, filter locally with useMemo:
      const filtered = useMemo(() => applyFilters(items, filters), [items, filters])
    - If server-side filtering is required, add debounce (200â€“300ms) before firing fetch, and cancel previous request via AbortController.
  4) Prevent re-render storms:
    - Memoize heavy components (CarCard) with React.memo
    - Ensure list key is stable (car.id)
    - Avoid recreating handler functions: useCallback for onChange handlers
  5) Ensure filter options UI does not reset selection:
    - Inputs must be controlled (value={filters.brand}) not defaultValue.
    - Select component should not remount; keep stable keys.

  Acceptance:
  - Selecting multiple filters never resets previous selections.
  - Switching filters rapidly feels instant for small datasets.
  - No behavior change besides correctness + performance.

### P3.C6 - Faceted filters sinkron, tetap cepat
    Implement faceted filters so filter options stay synchronized and impossible options are disabled (not causing bugs like BYD + Bekas).

    Requirements:
    - Filters: brand, condition, fuel, transmission, etc.
    - When user selects some filters, other filter option lists must update:
      - options with 0 matching cars become disabled (or hidden; choose disabled).
      - show counts per option if easy.

    Performance:
    - Must be fast and NOT refetch on every click for small datasets.
    - Compute everything client-side from already-loaded cars list.

    Implementation approach:
    1) Keep single source of truth:
      const [filters, setFilters] = useState({ brand:null, condition:null, fuel:null, transmission:null, ... })

    2) Compute filteredCars via useMemo:
      filteredCars = useMemo(() => applyFilters(cars, filters), [cars, filters])

    3) Compute facets (available options) via useMemo:
      For each filter dimension D:
        - Create "base" set by applying all filters EXCEPT D
        - Count options for D from that base set
      Example:
        baseForCondition = applyFilters(cars, { ...filters, condition:null })
        conditionCounts = countBy(baseForCondition, 'condition')
      Then render condition select options as:
        - enabled if count > 0
        - disabled if count == 0

    4) If current selected value becomes invalid (count==0 after another filter change):
      - auto-clear it (set to null) OR keep selected but show "0 results" state (choose auto-clear for better UX).

    5) Ensure state updates merge (functional setState) and selects are controlled.

    Acceptance:
    - Selecting brand that has no "Bekas" disables option Bekas in condition selector.
    - Changing filters does not reset unrelated selections unless they become invalid.
    - No lag when toggling filters on small datasets.

### P3.C7 - Fix â€œrouter.replace during renderâ€
    Fix React error: "Cannot update a component (Router) while rendering a different component (SalesDealerPage)".

    Cause:
    - router.replace() is called during render (syncUrlFromFilters called inside render or in a function executed during render).

    Do:
    1) Ensure router.replace is executed ONLY inside useEffect (or event handlers), never during render.
      - Remove any direct call to updateFilters()/syncUrlFromFilters from the component body/render path.

    2) Refactor pattern:
    - updateFilters should ONLY update state:
      const updateFilters = useCallback((patch) => {
        setFilters(prev => ({...prev, ...patch}));
      }, []);
    - Sync URL from filters in an effect:
      useEffect(() => {
        const qs = new URLSearchParams();
        // set params from filters...
        const next = qs.toString();
        const url = next ? `?${next}` : "?";
        // avoid redundant replace:
        if (url !== window.location.search) router.replace(url, { scroll:false });
      }, [filters, router]);

    3) Avoid infinite loop when initializing filters from URL:
    - On mount, read searchParams and set initial filters ONCE.
    - Use a ref flag:
      const didInit = useRef(false);
      useEffect(() => {
        if (didInit.current) return;
        didInit.current = true;
        setFilters(parsedFromUrl);
      }, [searchParams]);
    - In the URL-sync effect, skip until init is done (if needed).

    Acceptance:
    - No console error.
    - Filters still update URL.
    - Changing filters is instant; no render-time router calls.

### P3.C8 - Fix navigasi header
Fix header navigation anchor scroll on public sales page.
Menu items: "Profil" and "Lihat Mobil" must scroll to correct sections.

Tasks:
1) Ensure target sections exist with stable ids:
- Profile section wrapper must have id="profil"
- Cars/listing section wrapper must have id="lihat-mobil" (or id="mobil")
Pick ONE naming and make header links match exactly.

2) Update header links to use hash anchors that work on both:
- mobilhub.id/slug and slug.mobilhub.id
Implementation:
- Use href={`#profil`} and href={`#lihat-mobil`} (NO absolute path, NO /slug prefix)
- On click, prevent default and run smooth scroll:
  const el = document.getElementById(id); el?.scrollIntoView({behavior:'smooth', block:'start'})

3) Fix sticky header offset:
- Add scroll-margin-top on target sections:
  className="scroll-mt-24" (adjust to your header height)
So the section title is not hidden behind header.

4) Close mobile menu after navigation (if exists).

Acceptance:
- Clicking "Profil" scrolls to profile section.
- Clicking "Lihat Mobil" scrolls to listing section.
- Works on both root path tenants and subdomain tenants.
- Section headings are not covered by the sticky header.



------------------------------------------------

#### Home / Landing
- [x] Add explanation of package name (e.g. â€œGrowthâ€) on Home
- [ ] Leads from direct WhatsApp should be recorded into dashboard
- [x] Sales signup flow (Home):
  - Show popup after successful signup submission
  - Popup content:
    - Minimum payment information
    - Verification time: max 1x24h after clicking â€œDaftar Sekarangâ€
    - Instruction: send payment proof to admin
    - Custom domain note: â€œadditional + Rp xxxxâ€
- [ ] Clarify custom domain pricing (â€œadditional + Rp xxxxâ€)
- [x] Re-theme Mobil360 to MobilHub-style (navy/blue + red CTA) across Home + Public Sales + Dashboard + add modern icon
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-white.png
- [X] add new menu 'Harga', diklik ke section harga
- [X] switch section jadi, Header > Hero > Keunggulan > Harga > Sales Pilihan > Daftar Sales > Footer
- [x] Add loader page (CSS spinner via `PageLoader`)

#### Admin Dashboard
- [x] Fix bug: sales not activated by admin but still accessible via public domain
- [x] Fix bug: error when admin adds new sales
- [ ] Show package period information in Admin â†’ Sales Management
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-redblue.png
- [x] Add loader page (CSS spinner via `PageLoader`)

#### Sales Dashboard
- [x] Replace infinity icon with text â€œUnlimitedâ€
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
  - [x] Add loader page (CSS spinner via `PageLoader`)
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
  

#### Leads (Sales Follow-up) â€” Phase 1 (Basic)
- [x] Add Lead Status field + UI:
  - Status: NEW, CONTACTED, FOLLOW_UP, DEAL, LOST
  - Default: NEW
  - Editable from leads list/detail (sales dashboard)
- [x] Add WhatsApp â€œContactâ€ button on each lead:
  - Opens WA with prefilled template message (name + context)
  - After click, auto-update status to CONTACTED and set lastContactedAt = now
- [x] Add â€œLast contactedâ€ timestamp:
  - Store lastContactedAt
  - Show in leads list (e.g., â€œLast contacted: 2h agoâ€)
- [x] Add basic filters for sales:
  - Filter by status (NEW/CONTACTED/FOLLOW_UP/DEAL/LOST)
  - Sort by newest and by oldest (createdAt)
Notes:
- Phase 1 is intentionally simple (no reminders, no scoring, no automation).
- Must follow existing security rules (auth + CSRF on all write actions).

#### Public Sales Page
- [x] Fix unit status not syncing with backend on sales card/profile
- [x] Improve CTA text: â€œHubungi langsung, silakan hubungi nomor di bawahâ€
- [x] Change color text menu name like (Profil dll) to white and hover red (red like existing theme)
- [x] Change logo and use this R:\RDPA\Ryzens-hub\mobil360\public\img\logo-white.png
- [x] Add loader page (CSS spinner via `PageLoader`)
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
      - grid 2â€“3 columns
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
      - â€œLokasiâ€ card: city + address + google maps link (if address exists)
      - Contact card: WhatsApp (primary), Call (secondary), â€œKirim pesanâ€ (opens modal)
      - Optional: badges/plan (small)

      CENTER (main):
      - Filter bar row:
        - Merek (brand) dropdown/chips
        - Model dropdown/chips (optional if data exists)
        - Sort dropdown (Terbaru / Harga rendah / Harga tinggi)
      - Listings grid:
        - 3 columns cards (responsive 2â€“3)
        - Card shows: main photo, price, title (year+brand+model), condition, km, transmission
        - Card CTA: â€œKontakâ€ + â€œWhatsAppâ€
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
      - â€œKontak/WhatsAppâ€ buttons:
        - WhatsApp opens wa.me with sales phone and optional prefilled text
        - Message opens form; if opened from a listing card, auto-fill â€œMinat mobilâ€
      - Remove duplicated contact forms/sections; keep only ONE message form (modal/drawer).

      CONSTRAINTS
      - Use Mobil360 Tailwind theme/components (cards/buttons).
      - No schema changes, no new external APIs.
      - Avoid hydration issues: donâ€™t render relative time via Date.now() on SSR unless snapshot.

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

#### PACKAGE P1 - SETTING SLUG BASE ON PACKAGE

    Implement multi-tenant routing with wildcard subdomain on Vercel.

        Rules:
        - Growth: mobilhub.id/{slug}
        - Business/Enterprise: {slug}.mobilhub.id
        (Enforcement by plan will be done server-side in /sales/[slug] layout.)

        Middleware responsibilities (NO DB access):
        1) Extract host from request headers.
        2) Ignore internal routes:
          - /api, /_next, /favicon.ico, /robots.txt, /sitemap.xml
          - /dashboard, /login, /admin (and any existing internal areas)
        3) Determine tenant slug:
          A) If host is root (mobilhub.id or www.mobilhub.id):
              - slug = first path segment (e.g. /budi -> slug=budi)
              - if no segment -> allow homepage as-is
          B) If host is subdomain *.mobilhub.id:
              - slug = left-most subdomain (e.g. budi.mobilhub.id -> slug=budi)
        4) Reserved slugs must NOT be treated as tenants:
          ["www","app","admin","api","dashboard","login","static","cdn","assets","images"]
          If slug is reserved, do not rewrite.
        5) Rewrite tenant requests to internal canonical route:
          - /sales/{slug}{restPath}
          Examples:
          - mobilhub.id/budi -> /sales/budi
          - mobilhub.id/budi/mobil/123 -> /sales/budi/mobil/123
          - budi.mobilhub.id/ -> /sales/budi
          - budi.mobilhub.id/mobil/123 -> /sales/budi/mobil/123

        Implementation details:
        - Use Next.js middleware with NextResponse.rewrite.
        - Keep querystring intact.
        - Ensure it works in Next.js App Router + Vercel.

        Deliver:
        - Create/Update middleware.ts with matcher that avoids internal routes.
        - Add comments explaining the routing.

#### PACKAGE P1.1- cek plan + redirect 301 sesuai paket
    Enforce plan-based domain rules in the Sales public tenant layout.

    Target:
    - app/sales/[slug]/layout.tsx (or equivalent App Router layout for tenant)
    This layer MAY query DB.

    Requirements:
    1) Read tenant slug from route params.
    2) Detect request host (headers()) and determine current access mode:
      - isSubdomainRequest: host endsWith ".mobilhub.id" AND host is not "mobilhub.id"/"www.mobilhub.id"
      - isRootDomainRequest: host is "mobilhub.id" or "www.mobilhub.id"

    3) Fetch sales profile by slug from DB (Sales table):
      - fields needed: id, slug, planKey (growth|business|enterprise) (or current plan representation)
      - If slug not found: render 404 (notFound()).

    4) Redirect rules (PERMANENT 301):
      - If planKey == "growth" AND request is subdomain -> redirect to:
        https://mobilhub.id/{slug}{tenantPath}
      - If planKey in ("business","enterprise") AND request is root-domain path -> redirect to:
        https://{slug}.mobilhub.id{tenantPathRest}
      Notes:
      - tenantPath = path after /sales/{slug} (e.g. /mobil/123)
      - preserve querystring
      - Use Next.js redirect() with permanent redirect if available; otherwise NextResponse redirect with 308.

    5) Canonical SEO:
      - Set metadata / <link rel="canonical"> based on plan:
        - growth: https://mobilhub.id/{slug}{tenantPath}
        - business/enterprise: https://{slug}.mobilhub.id{tenantPath}
      Keep existing SEO logic; only add canonical if missing.

    6) Do NOT slow down page: only 1 DB query for sales profile.

    Deliver:
    - Implement host detection using next/headers.
    - Implement redirect logic.
    - Ensure no redirects happen for internal non-tenant routes (middleware already handles).
#### PACKAGE P1.2 - Reserved slug validation (create/edit sales)
  Add reserved slug validation for Sales slug on create/update.

  Reserved list (same as middleware):
  ["www","app","admin","api","dashboard","login","static","cdn","assets","images"]

  Rules:
  - Slug must be lowercase alnum + hyphen only.
  - Reject if slug in reserved list.
  - Reject if slug already used (unique).

  Update:
  - Validation layer used by Sales creation/edit form + API.
  - Return user-friendly error message:
    "Slug tidak tersedia, silakan pilih yang lain."
  No other business logic changes.
#### PACKAGE P1.3 - Tests / sanity checks (manual + automated if you have)
  Add verification steps (at least manual checklist in PR description or comments):

  Assume 2 accounts:
  - Growth: slug=andi
  - Business: slug=budi

  Expected:
  1) https://mobilhub.id/andi loads tenant andi (200).
  2) https://andi.mobilhub.id redirects (301/308) -> https://mobilhub.id/andi
  3) https://budi.mobilhub.id loads tenant budi (200).
  4) https://mobilhub.id/budi redirects (301/308) -> https://budi.mobilhub.id
  5) Internal routes unaffected:
    https://mobilhub.id/dashboard works
    https://mobilhub.id/api/... works
  6) Reserved slug not rewritten:
    https://admin.mobilhub.id should NOT map to tenant; should behave as admin route or 404.

#### PACKAGE P1.4
  Catatan penting (biar nggak kejebak)

  Middleware jangan query DB (biar cepat & stabil). Enforcement plan di layout server component.

  Redirect pakai 308 aman untuk preserve method (Vercel/Next sering pakai itu). 301 juga oke untuk GET.


---

### [x] P3.3.1 - Samakan Style Foto Profil + Tambah Notif Success untuk Semua Action (Dashboard Sales)
    Project: MobilHub (Next.js + React + Tailwind)
    Scope: UI/UX only, jangan ubah logic/API.

    1) Foto Profil

    Samakan style & ukuran foto profil di Dashboard Sales dengan yang dipakai di Sales Page (public):

    ukuran, aspect ratio, border radius, object-fit harus sama

    Jika perlu, buat shared component / shared className agar tidak duplikasi.

    Pastikan rapi di mobile, tidak overflow.

    2) Notif Berhasil (Global)

    Tambahkan toast/snackbar success & error.

    Tampilkan notif SETIAP action sukses:

    Simpan Profil

    Upload Foto Profil

    CRUD Promo

    CRUD Testimoni

    CRUD Mobil / update lead (jika ada)

    Success contoh: â€œBerhasil disimpanâ€

    Error: tampilkan message backend atau fallback.

    Jangan ubah flow existing, hanya tambahkan feedback UI.

    Rules

    Desktop & mobile aman.

    Tidak ubah business logic.

    Gunakan toast global (jika sudah ada, pakai yang existing).

    Output

    Sebutkan file yang diubah.

    Langkah verifikasi singkat.

### [x] P3.3.2 - Fix Desktop Leads Layout (Sticky Sidebar + Export Button)
    Project: MobilHub (Next.js + React + Tailwind)
    Scope: Desktop UI only, jangan ubah logic/API.

    Requirements

    Desktop only

    Sidebar HARUS FIXED / STICKY (tidak ikut scroll)

    Hanya konten kanan (main content / leads table) yang bisa scroll vertical

    Tidak ada double scrollbar

    Layout

    Gunakan struktur:

    Sidebar: fixed/sticky, full height

    Main content: overflow-y-auto, h-screen / calc(100vh - header)

    Pastikan header tetap rapi & tidak overlap

    Export Button

    Ubah teks: â€œExportâ€ â†’ â€œExport Leadâ€

    Beri warna (primary / accent, mis. hijau atau merah tema MobilHub)

    Button tetap di posisi sekarang (top-right konten)

    Rules

    Desktop only (>= md)

    Jangan ubah data fetching / logic leads

    Fokus layout & styling saja

    Output

    File yang diubah

    Ringkas perubahan

    Steps verifikasi desktop

    Implement now.

### [x] P3.3.3 - Sales page â†” Instant Nav + Fix Back to Sales URL
    Project: MobilHub (Next.js + React)
    Scope: perf & routing only, jangan ubah business logic/API.

    Goal

    Navigasi sales page â†” detail mobil terasa instant (no loading) dan tombol â€œKembali ke profil salesâ€ mengarah ke URL yang benar.

    Tasks

    Prefetch

    Semua link ke detail mobil & profil sales wajib pakai next/link.

    Aktifkan prefetch + router.prefetch() onHover/onTouch.

    Client cache

    Cache listing sales & detail mobil pakai TanStack Query / SWR.

    Set:

    staleTime 2â€“5 menit

    keepPreviousData: true

    Saat back, render dari cache (tanpa skeleton/loading).

    Persist state & scroll

    Simpan filter/sort/page (URL or store).

    Simpan & restore scrollY listing via sessionStorage.

    Fix URL â€œKembali ke profil salesâ€

    Di halaman detail mobil, tombol â€œKembali ke profil salesâ€ HARUS menuju root sales domain, bukan append slug ganda.

    Pastikan href = / (root), bukan /${salesSlug}.

    Contoh salah: https://dicky.mobilhub.id/dicky

    Benar: https://dicky.mobilhub.id/

    Jika saat ini href dibangun dari router.query.slug, hapus append slug tersebut.

    No refetch paksa

    Hindari cache: 'no-store', revalidate: 0, atau router.refresh() pada flow ini.

    Output

    File yang diubah

    Ringkas perubahan

    Cara test:

    Sales â†’ Detail â†’ Back (tanpa loading)

    Detail â†’ Kembali ke profil sales â†’ ke root domain

    Implement now.

### [x] P3.3.4 - Notif Lead Baru (Form + Klik WA) + Bell Badge
    Project MobilHub (Next.js/React/TS). Scope: tambah notif layer, jangan ubah business logic inti.

    Goal

    Lead baru dari form dan dari klik tombol WhatsApp memicu:

    push notif (tetap muncul walau user lagi buka YouTube) via Web Push + service worker/PWA

    icon bell di dashboard dengan badge angka unreadCount (mis 2)

    Implement

    Track klik WA = buat lead

    Saat user klik tombol WA di sales page/detail, sebelum redirect ke wa.me, call POST /api/leads/wa-click

    Payload minimal: salesSlug/salesId, carId(optional), pageUrl, utm/ref(optional)

    Server: insert lead record (type=WA_CLICK) + insert notification record (readAt=null)

    DB/Prisma

    Add models:

    Notification { id, userId, type:'LEAD_NEW', leadId, createdAt, readAt }

    PushSubscription { id, userId, endpoint, p256dh, auth, createdAt }

    Realtime unread badge (dashboard)

    Create SSE endpoint /api/notifications/stream (auth required) push {unreadCount, lastNotification}

    Client dashboard:

    Bell icon top-right + badge = unreadCount

    Subscribe SSE on mount; fallback polling /api/notifications/unread-count tiap 15â€“30s jika SSE fail

    Dropdown list latest notif (20) + â€œMark all readâ€ + mark per item (PATCH set readAt)

    Web Push (idle notif)

    Add endpoints:

    POST /api/push/subscribe store browser subscription for sales

    POST /api/push/unsubscribe

    Add service worker (PWA) handle push + notificationclick open /dashboard/leads?highlight=<leadId>

    On new notification: send Web Push to all subscriptions for that sales (VAPID). Payload title/body + url.

    UX rules

    Donâ€™t block redirect WA: use navigator.sendBeacon or fire-and-forget fetch with timeout <= 300ms, then proceed to wa.me.

    Dedup: prevent multiple leads from rapid double click (server rate limit per ip+sales+car within ~10s).

    Output

    List files changed

    Manual test:

    Click WA button â†’ lead created + bell badge increments

    Open dashboard in another tab/device â†’ realtime badge updates

    Enable push, close tab, trigger lead â†’ push notif appears, click opens leads page

    Implement now.

### [x] P3.3.5 - Fix iOS PWA support detection + SW register
    Fix â€œbrowser tidak mendukung notifikasiâ€ false-negative on iOS Safari PWA.

    Update support check:

    const hasApis = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window)

    const isStandalone = (window.matchMedia?.('(display-mode: standalone)')?.matches) || (navigator.standalone === true)

    Logic:

    If !hasApis => show â€œBrowser tidak mendukungâ€

    Else if iOS && !isStandalone => show â€œiPhone: Add to Home Screen lalu buka dari ikonâ€

    Else allow enable push flow.

    Ensure service worker is registered client-side on dashboard load:

    navigator.serviceWorker.register('/sw.js', { scope: '/' })

    Ensure permission request only on user click:

    await Notification.requestPermission() inside click handler.

    Add debug log (dev only) printing hasApis/isStandalone values.

    Donâ€™t change non-iOS behavior.

### [] P3.3.6 - Debug hasApis di iOS
    In notifications-bell.tsx, when !hasApis, show small debug text (dev only) listing which APIs missing:

    swOk = 'serviceWorker' in navigator

    pushOk = 'PushManager' in window

    notifOk = 'Notification' in window

    Render: Missing: ${!swOk?'serviceWorker ':''}${!pushOk?'PushManager ':''}${!notifOk?'Notification ':''}

    Also in register-service-worker.tsx, after register, log:

    reg.scope, navigator.serviceWorker.controller?.state

    and await navigator.serviceWorker.ready success/fail.

    Donâ€™t affect prod UI (guard with process.env.NODE_ENV !== 'production').

    Dengan itu kamu bakal langsung tau: yang hilang PushManager atau serviceWorker atau Notification.

### [x] P3.3.7 - MOBILHUB â€” SUPER NGEBUT PERFORMANCE PATCH (MOBILE-FIRST)
    Goal: Make public sales page + car detail feel INSTANT on first load.
    Target (mobile):
    - LCP < 2.5s, Speed Index < 4s, Performance > 90
    Rules:
    - Do NOT change business logic (filtering, pricing, lead flow).
    - Only change rendering strategy, caching, image, and bundling.
    - Keep SEO intact (title/description/canonical), but STOP blocking render on heavy data.

    ## 0) Measure baseline (must be documented)
    - Add a short note in PR description: before/after Lighthouse (mobile + desktop) + key metrics (LCP, TTFB, Speed Index).
    - Add `console.time` only in dev if needed; remove before final.

    ---

    ## 1) Stop blocking initial render with slow server data
    ### Problem
    Document request latency is huge (7s+). SSR is waiting for data before showing anything.

    ### Fix (mandatory)
    - Split page into:
      A) FAST server shell (static hero + header + SEO meta + skeleton UI)
      B) Client data hydration for listing

    Implementation requirements:
    - The server component must render immediately with skeleton cards matching final layout.
    - The client component fetches listing after mount (or using SWR/React Query).
    - Must support initial filters from URL (read params in client, not server blocking).

    ### Tasks
    1. Identify these pages/components:
    - Public sales listing page (sales subdomain page)
    - Car detail page

    2. Refactor so server renders:
    - Layout, header, hero, search/filter UI, skeleton list
    WITHOUT awaiting listing fetch.

    3. Move listing fetch to client:
    - Create `CarsGridClient.tsx` (use client)
    - It accepts `initialQuery` object derived from `searchParams` but does not require server fetch.

    4. Use fetch caching:
    - Use `fetch(url, { next: { revalidate: 60, tags: [...] } })` for API routes if applicable.
    - For server APIs that are dynamic per salesId, use `revalidate: 30-120` depending usage.

    Acceptance:
    - First paint shows hero + skeleton within 0.5-1s on mobile.
    - Listing loads progressively after.

    ---

    ## 2) LCP MUST be a prioritized, sized image (critical)
    ### Problem
    LCP is slow on mobile; hero/first card image not prioritized and no explicit dimensions.

    ### Fix (mandatory)
    - For Next.js Image:
      - LCP image must have:
        `priority`, `fetchPriority="high"`, explicit `width` & `height`, correct `sizes`
      - Non-LCP images must be lazy and low priority.

    ### Tasks
    1. Determine the LCP element on:
    - sales page (likely first car card image or hero)
    - car detail (main photo)

    2. Update:
    - LCP image:
    ```tsx
    <Image
      src={...}
      alt={...}
      priority
      fetchPriority="high"
      width={...}
      height={...}
      sizes="(max-width: 640px) 100vw, 600px"
      placeholder="blur"
      blurDataURL={...} // can be a tiny fallback if no real blur
    />
    All other listing images:

    tsx
    Copy code
    loading="lazy"
    fetchPriority="low"
    Ensure aspect ratio is stable (no layout shift):

    Add aspect-[3/2] or the correct ratio wrapper.

    Acceptance:

    LCP drops below 2.5s on mobile.

    3) Kill â€œlegacy JSâ€ + reduce main-thread work
    Problem
    Too much JS loaded above-the-fold.

    Fix (mandatory)
    Any heavy UI modules MUST be dynamically imported with ssr:false if not needed for SEO.
    Examples: gallery carousel, fancy animation, large icon packs, map, complex filters.

    Tasks
    Audit imports on sales page + car detail:

    Remove unused libraries

    Replace icon packs with direct imports

    Remove framer-motion from above-the-fold or lazy-load it

    Dynamic import heavy components:

    tsx
    Copy code
    const Gallery = dynamic(() => import("./Gallery"), { ssr: false })
    Ensure no Date.now(), Math.random(), or window branching in server render to avoid hydration issues.

    Acceptance:

    Total JS reduced and Lighthouse â€œReduce unused JSâ€ improves.

    No hydration errors.

    4) Images optimization: explicit width/height + responsive sizes everywhere
    Tasks
    For every Image in listing & detail:

    Must have width & height or fill with parent sized.

    Provide sizes.

    Ensure no raw <img> without dimensions unless absolutely needed.

    Acceptance:

    Lighthouse â€œimage elements do not have explicit width/heightâ€ must be resolved.

    5) Skeleton must match final layout (perceived speed)
    Tasks
    Build skeletons that match:

    number of lines, card height, image ratio, spacing

    Use the SAME grid layout and spacing so when data arrives it doesnâ€™t reflow.

    Acceptance:

    No big layout shift when listing loads.

    6) Network: preconnect/dns-prefetch and preload LCP
    Tasks
    Add in <head> for relevant origins:

    dns-prefetch and preconnect to image CDN / API host if external

    Preload the LCP image if itâ€™s known:

    <link rel="preload" as="image" href="...">

    Acceptance:

    Lower connection overhead on mobile.

    7) Caching strategy (big win)
    Tasks
    If listing data comes from your own API routes:

    Ensure those routes set caching headers (or Next fetch cache) appropriately:

    revalidate 60s (or 30s if frequent changes)

    Tag-based invalidation if you already have it.

    If prisma queries are on server:

    Wrap server fetch with unstable_cache (or equivalent) keyed by salesId + filters.

    Acceptance:

    Repeat visits are significantly faster.

    8) Deliverables
    PR with:

    Updated components split server shell + client listing

    LCP image prioritized + sized

    Skeleton layout improved

    Dynamic imports for heavy modules

    Caching adjustments

    Provide verification steps:

    Lighthouse mobile before/after

    Confirm SEO meta still correct

    Confirm filters from URL still work

    Confirm no horizontal overflow on mobile

    IMPORTANT:

    Keep existing UI as much as possible.

    Do not change database schema.

    Do not change lead submission logic.

### [] P3.3.8 - Fix Supabase render image 400: `querystring/format must be equal to one of the allowed values`
    Context:
    We use Supabase Storage image render endpoint:
    `/storage/v1/render/image/public/...`
    Some images fail because URL appends `format=webp`. Supabase render endpoint rejects `webp` for `format`.

    Task:
    1) Find ALL places generating Supabase render URLs (helpers, mappers, components).
    2) Remove `format=webp` from render URLs.
    3) Optionally set `format=origin` ONLY if a `format` param is required; otherwise omit `format` entirely.
    4) Keep width/quality params as-is.
    5) Ensure both desktop + mobile gallery thumbnails and main image use the fixed URL.
    6) Add small unit/helper test or quick assertion (if project has tests) OR add a dev-only console warn when a render URL contains `format=webp`.

    Acceptance:
    - No Supabase image URL contains `format=webp`.
    - Images load (no 400) on car detail gallery and listing cards.
    - No behavior/UI change besides images appearing.

    Do NOT:
    - Change storage bucket/path logic.
    - Change DB schema.
    - Change business logic.

    Output:
    - Provide diff + list of files changed.
    - Provide manual verify steps: open 1 car detail page and confirm all gallery images load.

### [] P3.3.9 - Fix Runtime RangeError: Invalid time value on CarDetailPage

      Trace points to `formatIndonesianDate()` being called with invalid date.
      Goal: Prevent crash; show safe fallback when date is missing/invalid.

      Tasks:
      1) Locate `formatIndonesianDate` implementation and all call sites (CarDetailPage).
      2) Make `formatIndonesianDate` resilient:
        - Accept `string | number | Date | null | undefined`
        - Convert safely:
          - if input is Date -> use it
          - else `const d = new Date(input)`
        - Validate:
          - if `!input` OR `Number.isNaN(d.getTime())` => return "-" (or empty string) and NEVER throw.
      3) If date is a string in non-ISO format (e.g. "26 Desember 2025"), do NOT rely on `new Date(str)`:
        - Prefer passing ISO from backend/DB
        - If cannot, add minimal parser for Indonesian month names -> Date (optional), but still must not throw.
      4) Update CarDetailPage:
        - Ensure you pass correct field (createdAt/updatedAt) and handle null with fallback.
      5) Add quick tests or dev assertions:
        - formatIndonesianDate(undefined) => "-"
        - formatIndonesianDate("invalid") => "-"
        - formatIndonesianDate(valid ISO) => formatted Indonesian date

      Acceptance:
      - Opening car detail page never crashes even if date field is null/invalid.
      - Date renders properly when valid, fallback when invalid.
      - No other behavior changes.

      Output:
      - Diff + files changed + manual verify steps (open 2 car detail pages: one with date, one without).

### [x] P3.3.10 - MOBILHUB â€” DASHBOARD ZERO-LOADING ARCHITECTURE (EXTREME PERFORMANCE)
    MISSION:
    Dashboard (Sales + Admin) must feel INSTANT.
    User perception: NO loading, NO spinner, NO blank state.
    Data may arrive later, but UI must appear immediately.

    Hard Targets:
    - First Paint < 500ms
    - Route change feels instant
    - Zero blocking SSR
    - Zero runtime crash
    - Mobile & desktop equally fast

    NON-NEGOTIABLE RULES:
    - Do NOT change business logic.
    - Do NOT change DB schema.
    - UI look must remain identical.
    - Only rendering, caching, prefetching, and scheduling allowed.

    ---

    ## 0) GOLDEN RULE (MANDATORY)
    ðŸš« SSR MUST NEVER WAIT FOR DATA  
    âœ… SSR = UI shell + skeleton only  
    âœ… ALL real data = cached + prefetched + hydrated

    If any server component awaits Prisma/fetch â†’ FIX IT.

    ---

    ## 1) DASHBOARD FAST SHELL (CORE)
    Refactor ALL dashboard pages into:

    A) Server Shell (instant):
    - Sidebar
    - Topbar
    - Page layout
    - Cards placeholders
    - Table skeletons

    B) Client Hydration:
    - Stats
    - Tables
    - Charts
    - Detail panels

    Tasks:
    1. Server components must NOT await:
      - Prisma
      - fetch
      - auth-dependent heavy data
    2. Replace loaders with skeletons matching final layout.
    3. Skeleton must be rendered on FIRST paint.

    Acceptance:
    - Dashboard visible instantly even on slow network.

    ---

    ## 2) ZERO-LOADING NAVIGATION (CRITICAL)
    Goal: Clicking menu feels like SPA with memory cache.

    Tasks:
    1. Prefetch ALL dashboard routes on idle:
    ```ts
    router.prefetch("/dashboard/cars")
    router.prefetch("/dashboard/leads")
    router.prefetch("/dashboard/settings")
    Prefetch data in background AFTER first paint:

    Use requestIdleCallback / useEffect

    Store result in cache (SWR / React Query)

    On route change:

    NEVER show spinner

    Reuse cached skeleton + data

    Acceptance:

    Sidebar click feels instant (no white flash, no loader).

    3) AGGRESSIVE DATA CACHING (NO MERCY)
    Tasks:

    All dashboard APIs:

    MUST use cache or revalidate

    Stats: revalidate 30â€“60s

    Tables: revalidate 30s

    Key cache by:

    userId

    role

    page + filter

    On mutation (create/update/delete):

    Optimistically update UI

    Revalidate in background

    Acceptance:

    Reload dashboard â†’ data already there.

    No refetch storm.

    4) PREFETCH DATA BEFORE USER NEEDS IT
    Tasks:

    When dashboard loads:

    Prefetch:

    cars list

    leads list

    stats

    When hovering sidebar item:

    Prefetch that page data.

    Acceptance:

    User never waits for data theyâ€™re about to open.

    5) HEAVY COMPONENT ISOLATION
    Rules:

    Charts, analytics, large tables MUST NOT block render.

    Tasks:

    ts
    Copy code
    dynamic(() => import("./Chart"), { ssr: false })
    Apply to:

    Charts

    Analytics widgets

    Any table > 20 rows with complex cells

    Acceptance:

    Main thread never blocked at load.

    6) IMAGE & ASSET HARD RULES
    Tasks:

    NO format=webp in Supabase render URLs.

    All images:

    width & height set

    stable aspect ratio

    Dashboard icons:

    Prefer SVG inline

    Avoid large icon libraries

    Acceptance:

    No layout shift

    No 400 image errors

    7) DATE & FORMAT SAFETY (ANTI-CRASH)
    Tasks:

    Harden formatIndonesianDate:

    Accept null/undefined

    Validate Date

    Return "-" if invalid

    Enforce usage everywhere in dashboard.

    Acceptance:

    Zero Invalid time value runtime errors.

    8) JS & RENDER OPTIMIZATION
    Tasks:

    Memoize:

    Table row renderers

    Derived stats

    Remove:

    Unused imports

    Legacy JS

    No Date.now(), Math.random() in render.

    Acceptance:

    Smooth scroll

    No unnecessary re-render

    9) PERCEIVED PERFORMANCE TRICKS (IMPORTANT)
    Tasks:

    Always show UI first, data second.

    Skeleton must look like final content.

    Avoid spinners â€” use shimmer skeletons only.

    Never block interaction.

    Acceptance:

    User feels app is instant even if network slow.

    10) DELIVERABLES
    Refactored dashboard pages:

    Zero blocking SSR

    Prefetched routes + data

    Aggressive caching

    List of files changed

    Manual verification:

    Cold load dashboard

    Click all sidebar items

    No spinner, no blank

    Mobile & desktop both instant

    FINAL CHECK:

    Verification steps (automated):
    - `npm run lint`
    - `npm test`
    - `npm run build`

    Verification steps (manual):
    - Open `/dashboard` with slow network: skeleton appears instantly, data hydrates later.
    - Click all dashboard sidebar menus: no blank/white flash; skeleton+cached data reused.
    - Create/update/delete cars/promos/testimonials + edit profile: returns to list without full refresh; data updates via cache invalidation.
    If user ever sees a blank screen or spinner â†’ FAILED.

### [x] P3.3.11 - Fix GLOBAL: all dashboard Edit pages stuck on skeleton / not opening data
    Goal:
    No edit page (cars, promo, testimoni, profil, etc) should ever show infinite skeleton.
    Standardize a single robust "EditPage" pattern used everywhere.

    Rules:
    - No business logic change
    - No DB/schema change
    - UI stays same (only loading/error behavior)
    - Must work for all edit routes: /dashboard/**/[id]

    Tasks:
    1) Identify ALL edit routes/pages/components in dashboard (cars, promo, testimoni, profil, etc).
    2) Create a shared client hook/component pattern:
      - `useEditResource(id, fetcher)` OR `EditPageBoundary`
      Behavior:
      - If `!id` => show skeleton (short) but do not fetch
      - When id exists => fetch
      - Use try/catch/finally so `loading` always ends
      - Return `{ data, isLoading, error, refetch }`
      - If error => render error state (not skeleton forever) with "Muat ulang"

    3) Ensure every edit page uses client-side fetching correctly:
      - Add `"use client"` where using hooks/events
      - Validate `id`:
        - `const idNum = Number(id); if (!Number.isFinite(idNum)) -> error state`
      - Ensure SWR/ReactQuery key is not null once id exists
      - Ensure any API call includes proper auth/session (same-origin)

    4) Replace any "infinite skeleton" logic:
      - Remove patterns like: `if (!data) return <Skeleton/>` (this can loop forever)
      - Instead: `if (isLoading) skeleton; else if (error) error; else render form`

    5) Add a reusable ErrorEmptyState component:
      - message includes status code if available
      - button calls `refetch()`

    6) Verification checklist:
      - Open each edit page with valid id -> skeleton briefly -> form filled
      - Open with invalid id -> error state shown
      - Simulate API failure -> error shown + can retry
      - No page stays on skeleton forever

    Output:
    - Diff + files changed list
    - Manual verify steps per module (cars/promo/testimoni/profil)

    Verification steps (manual):
    - Open `/dashboard/cars/{id}` valid: skeleton sebentar -> form terisi.
    - Open `/dashboard/promos/{id}` valid: skeleton sebentar -> form terisi.
    - Open `/dashboard/testimonials/{id}` valid: skeleton sebentar -> form terisi.
    - Open invalid id (e.g. `/dashboard/cars/xxx`): tampil error state + tombol "Muat ulang" (bukan skeleton selamanya).
    - Profile `/dashboard/profile`:
      - Sales user: form tampil.
      - Non-sales user: error state (bukan skeleton selamanya).

### [x] P3.3.12 - FIX MOBILE DASHBOARD BUGS (PERF + STUCK)

    Bugs to fix (mobile):
    1) After login, dashboard waits ~7s for data.
    2) First open menu "Mobil" (and others) often stuck until manual refresh.
    3) Edit mobil page still waits ~4s.

    Rules:
    - No business logic changes.
    - No DB/schema changes.
    - UI look same (only loading strategy/perf).
    - Must work on mobile first (slow CPU/network).

    ---

    ## A) Make dashboard instant after login (no blocking)
    1) Ensure dashboard root/layout does NOT await heavy data (Prisma/fetch).
    - Server render must be: layout + sidebar + topbar + skeletons only.
    - Move stats/tables fetch to client components.

    2) Replace any global spinner with section skeletons matching final layout.

    Acceptance:
    - After login, dashboard shell appears immediately (<1s) while data hydrates.

    ---

    ## B) Fix "menu stuck until refresh" (hydration/fetch never runs)
    1) Find affected pages: cars list, leads, promo, etc.
    2) Root causes to check and fix:
    - Missing `"use client"` on components using useEffect/useState/router.
    - Data hook key is null (id/params undefined) and never becomes non-null.
    - useEffect dependency bug: fetch runs with undefined params then never reruns.
    - Errors swallowed: fetch fails but UI keeps skeleton forever.

    3) Standardize pattern for all list pages:
    - Client component fetches on mount with stable key.
    - ALWAYS end loading: try/catch/finally.
    - If error => show error state + "Muat ulang" button (never infinite skeleton).
    - If empty => show empty state.

    Acceptance:
    - Open "Mobil" first time (no refresh) -> skeleton briefly -> list appears OR error state with retry.

    ---

    ## C) Make Edit Mobil feel instant (no 4s wait)
    1) Edit page must open instantly with skeleton form (same layout).
    2) Fetch detail data client-side with cache:
    - Use SWR/React Query (preferred) OR custom cache.
    - Key by id, with `staleTime` 60s (or SWR dedupe).
    - Prefetch detail data when user taps "Edit" from list (onClick triggers prefetch before route push).

    3) Ensure no blocking SSR on edit route:
    - Server renders shell + skeleton only.
    - Client hydrates data.

    Acceptance:
    - Navigate to edit: immediate UI, data fills fast; repeat open is near-instant due to cache/prefetch.

    ---

    ## D) Prefetch to eliminate perceived loading
    1) When dashboard loads, prefetch common routes + data in background (idle):
    - /dashboard/cars
    - /dashboard/leads
    - /dashboard/profile
    2) On sidebar tap/hover: router.prefetch(route)
    3) On list row visible: prefetch car detail for that row (lightweight).

    Acceptance:
    - Mobile navigation feels instant.

    ---

    ## E) Caching for API/routes (biggest win)
    1) For dashboard API endpoints:
    - Stats: revalidate 30â€“60s
    - Lists: revalidate 30s
    2) Avoid refetch storms:
    - dedupe requests
    - cancel/ignore outdated requests on rapid navigation

    Acceptance:
    - 2nd visit is much faster; no multiple identical requests.

    ---

    ## F) Deliverables
    - Apply changes to dashboard root + Cars list + Edit car (and shared utilities).
    - Add shared hooks/components:
      - `useResourceList(...)`
      - `useResourceDetail(id, ...)`
      - `ErrorState` with retry
    - Provide files changed + manual mobile verify:
      1) Login -> dashboard visible instantly
      2) Tap Mobil -> list loads without refresh
      3) Tap Edit -> skeleton instant, data fills quickly
      4) Disable network -> error state appears (no infinite skeleton)

    Verification steps (automated):
    - `npm run lint`
    - `npm test`
    - `npm run build`

    Verification steps (manual, mobile):
    - Login -> buka `/dashboard`: shell+skeleton muncul cepat, data hydrate tanpa stuck.
    - Tap menu `Mobil` pertama kali: tidak perlu refresh; jika fetch gagal, tampil error state + tombol retry.
    - Tap `Edit` dari list mobil: prefetch detail berjalan, skeleton form langsung, data lebih cepat terisi; buka ulang masih cepat (cache 60s).
    - Matikan network lalu buka `/dashboard/cars`: tampil error state (bukan skeleton selamanya) dan tombol `Muat ulang`.

### [x] P3.3.13 - DASHBOARD PERF HOTFIX (REMOVE WEBPUSH + FIX SLOW + FIX EDIT STUCK)
    Context:
    Dashboard still slow (~6s). Edit car often stuck, shows "gagal memuat data", retry works but still very slow.
    Web push lead (webpush/pushSubscription) likely adds heavy init. We want to REMOVE it for now.
    New requirement: do NOT use webpush. Only show "jumlah lead baru" on bell when sales opens dashboard.

    Rules:
    - No business logic changes besides disabling webpush feature.
    - No DB/schema changes.
    - Keep UI same, only bell shows badge count.
    - Must be mobile-first fast.

    ---

    ## A) REMOVE WEBPUSH COMPLETELY (for now)
    1) Find and disable all webpush related code in dashboard:
    - service worker registration
    - PushSubscription create/update/delete
    - notification permission request
    - webpush sending/subscribe endpoints usage
    2) Ensure dashboard does NOT request Notification permission.
    3) Ensure no webpush libs are imported in dashboard bundle.

    Acceptance:
    - No webpush network calls.
    - No SW registration for push.
    - No permission prompt.

    ---

    ## B) Replace with LIGHT "new leads count" badge on bell
    1) Implement simple API: GET `/api/dashboard/leads/unread-count`
    - returns `{ count: number }`
    - count = leads created since lastSeen OR leads with `isRead=false` for that sales user.
    - If you already have Notification table: use that (type lead, isRead=false).
    - If no read state exists, implement minimal "lastSeenLeadsAt" per user WITHOUT schema change:
      - Use existing user.updatedAt? (not good)
      - Prefer existing Notification table if available
      - Else fallback: count leads created in last X hours (e.g. 24h) as temporary.

    2) On dashboard shell:
    - render bell immediately (no blocking)
    - client fetch count AFTER mount (use SWR with dedupe + stale cache)
    - polling optional: every 60s (NOT aggressive)

    Acceptance:
    - Badge appears quickly and updates.
    - No heavy initialization.

    ---

    ## C) FIX DASHBOARD STILL SLOW (~6s)
    Root causes to eliminate:
    - SSR waiting for Prisma/fetch
    - auth/session checked repeatedly with heavy queries
    - sequential requests

    Tasks:
    1) Ensure dashboard root layout/page does NOT await any heavy data.
    - Server renders: sidebar/topbar/skeleton only.
    - Move stats/tables fetch to client.

    2) For dashboard APIs:
    - Parallelize queries (Promise.all)
    - Add caching/revalidate:
      - stats revalidate 30-60s
      - lists revalidate 30s
    - Dedupe identical requests (SWR/ReactQuery).

    3) Add prefetch after login:
    - router.prefetch common routes
    - prefetch critical dashboard APIs on idle

    Acceptance:
    - After login: UI visible < 1s, data hydrates progressively.
    - No request storm.

    ---

    ## D) FIX EDIT MOBIL STUCK + ERROR + STILL SLOW
    Symptoms:
    - edit page loads skeleton then error "gagal memuat data"
    - clicking "muat ulang" works
    Likely causes:
    - id not ready / wrong dependency
    - fetch called without credentials/session on first navigation
    - aborted request on route transition
    - errors swallowed + loading state wrong

    Tasks:
    1) Standardize edit detail loader:
    - MUST be client component
    - if `!id` => do nothing (keep skeleton)
    - fetch in try/catch/finally => ALWAYS end loading
    - if error => show error state + retry button

    2) Ensure request is stable and authenticated:
    - Use same-origin fetch (do NOT set mode:no-cors)
    - Do not call API before session is ready.
    - If using server actions, avoid mixing with client fetch that races.

    3) Fix "first navigation fails but refresh works":
    - When navigating from list -> edit, ensure:
      - prefetch detail API before router.push
      - OR delay fetch until router params are available
      - Cancel/ignore stale requests on unmount

    4) Add caching for detail:
    - staleTime 60s / SWR dedupe
    - repeat open should be instant

    5) Speed:
    - Ensure edit route SSR does NOT await prisma detail
    - move detail fetch to client + cache
    - if API is slow, optimize endpoint:
      - fetch only needed fields
      - add index/use correct where
      - parallelize sub-queries
      - add short cache (revalidate 30s)

    Acceptance:
    - Open edit car: no stuck, either data loads or error with retry (no infinite skeleton).
    - First open works without refresh.
    - Repeat open is much faster due cache/prefetch.

    ---

    ## E) Output
    - List files changed
    - Manual verify (mobile):
      1) Login -> dashboard shell instant
      2) Bell shows lead badge count (no push permission prompt)
      3) Open cars list -> works first try
      4) Open edit car -> works first try, no stuck, faster
      5) Network slow -> shows error state with retry (no infinite skeleton)

    Verification steps (automated):
    - `npm run lint`
    - `npm test`
    - `npm run build`

    Verification steps (manual, mobile):
    - Login -> open `/dashboard`: shell+skeleton muncul cepat, tidak ada prompt permission notifikasi.
    - Pastikan tidak ada request ke `/api/push/*` dan tidak ada SW register untuk push.
    - Bell badge ambil dari `/api/dashboard/leads/unread-count` dan refresh tiap ~60s.
    - Open `/dashboard/cars` lalu tap `Edit`: tidak stuck, data load first-try (prefetch + retry 401 sekali).
    - Simulasikan network error: list/edit tampil error state + tombol retry (bukan skeleton selamanya).

### [x] P3.3.14 - Fix Dashboard Leads: notif badge doesn't clear + Status column cut off (desktop & mobile)

    A) NOTIF BADGE SHOULD CLEAR
    Problem:
    Bell shows badge "1", clicking bell does not clear it.

    Goal:
    When user opens Leads page OR clicks bell dropdown, badge count updates to 0 (mark as seen/read).

    Tasks:
    1) Identify current badge source:
    - unread leads count OR Notification table OR computed leads since lastSeen.
    2) Implement "mark seen" flow (no webpush):
    - Add API: POST `/api/dashboard/leads/mark-seen`
      - Marks all current unread notifications as read OR updates user's lastSeenLeadsAt.
      - Return `{ ok: true }`.
    - On client:
      - When user clicks bell OR navigates to `/dashboard/leads`, call mark-seen.
      - Optimistically set badge count to 0 immediately, then revalidate count.
    3) Ensure SWR/ReactQuery cache is updated:
    - `mutate('/api/dashboard/leads/unread-count', { count: 0 }, false)`
    - then `mutate('/api/dashboard/leads/unread-count')`

    Acceptance:
    - Badge decreases to 0 instantly after clicking bell or opening Leads.
    - Reload page: badge remains 0 unless new leads exist.

    ---

    B) TABLE COLUMN "STATUS" CUT OFF (DESKTOP + MOBILE)
    Problem:
    Status dropdown/cell is too narrow; content clipped.

    Tasks:
    1) Desktop table:
    - Use fixed table layout rules:
      - set `min-w` for Status column and Action column
      - prevent columns from shrinking too much
    - Suggested Tailwind:
      - table wrapper: `overflow-x-auto`
      - table: `min-w-[900px] w-full`
      - status col: `min-w-[140px] whitespace-nowrap`
      - cells: `align-middle`
    2) Mobile:
    - Do NOT force tiny columns.
    Choose one:
      Option 1) Keep table but enable horizontal scroll:
      - wrapper `w-full overflow-x-auto`
      - table `min-w-[900px]`
      Option 2) Better UX: render leads as cards on mobile (recommended):
      - Desktop: table
      - Mobile: card list with stacked fields (Name, Contact, Status dropdown, Action button)

    3) Ensure Status dropdown fits:
    - Set select width: `w-full min-w-[140px]` (desktop)
    - On mobile card: `w-full`

    Acceptance:
    - Desktop: Status column not clipped.
    - Mobile: layout readable; no squished columns; either scrollable table or card UI.
    - No horizontal page overflow beyond intended scroller.

    Output:
    - Diff + files changed
    - Manual verify:
      - Create 1 unread lead => badge shows 1
      - Click bell or open Leads => badge becomes 0
      - Resize desktop/mobile => status column visible and aligned

    Done:
    - Added POST `/api/dashboard/leads/mark-seen` to mark unread lead notifications as read.
    - Bell badge clears optimistically on click and when `/dashboard/leads` is opened (then revalidates).
    - Leads table keeps `Status`/`Aksi` readable via min-width columns and a minimum table width.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.15 - MOBILE UI BUGFIX PACK (9 ITEMS)

    Rules:
    - Jangan ubah desain besar / style card (kecuali spacing yang diminta).
    - Fokus mobile-first, desktop tidak boleh rusak.
    - Pastikan tidak ada horizontal overflow (kecuali scroller yang memang boleh).

    ---

    ## 1) (Image 1) Tombol kiri/kanan di HP (gallery)
    Add prev/next buttons overlay on mobile same like desktop:
    - Show on mobile (>=sm? but also base) with proper z-index.
    - Tap areas large (44px min), accessible.
    Acceptance: di HP ada tombol kiri/kanan untuk foto utama.

    ---

    ## 2) (Image 2) Section jadi 3 kolom
    Ubah grid pada section tersebut jadi 3 kolom di mobile:
    - `grid grid-cols-3 gap-?`
    - Jaga wrap & tidak overflow.
    Acceptance: elemen tampil 3 kolom rapi di HP.

    ---

    ## 3) (Image 3) WhatsApp tidak bisa chat (format nomor)
    Implement normalize phone -> E.164 +62:
    - Remove spaces, dashes, parentheses.
    - If starts with "0" => replace with "62"
    - If starts with "+62" => keep
    - If starts with "62" => keep
    - Build WA link: `https://wa.me/{number}` (digits only, no "+")
    Acceptance: klik WhatsApp selalu membuka chat valid.

    ---

    ## 4) (Image 4) Foto besar bisa swipe kiri/kanan
    Enable touch swipe on main image viewer:
    - Add pointer/touch handlers OR use lightweight swipe lib.
    - Support:
      - swipe left => next
      - swipe right => prev
    - Prevent vertical scroll lock unless horizontal gesture detected.
    Acceptance: swipe foto besar bekerja halus di HP.

    ---

    ## 5) (Image 5) Detail page: sticky bottom menu + header sama seperti sales page
    On car detail page (mobile):
    - Add same header/nav as sales page (sections: Profil, Lihat Mobil, Promo & Testimoni, Kontak) if relevant.
    - Add sticky bottom action bar (WhatsApp/Telepon/Pesan) like sales page.
    - Ensure sticky bar doesn't cover content (add bottom padding).
    Acceptance: detail page punya header + sticky bottom bar konsisten.

    ---

    ## 6) (Image 6) Spacing harga lebih mepet (tanpa ubah style card)
    Only reduce vertical gap between title/model and price block:
    - Adjust margins/padding ONLY around price area.
    - Do not change font sizes or colors.
    Acceptance: jarak price lebih rapat, card style sama.

    ---

    ## 7) (Image 7) Font size "Jakarta" kebesaran
    Set city/location text to same typography scale as other metadata:
    - Use same class as line below (dealership).
    Acceptance: "Jakarta" tidak lebih besar dari teks lainnya.

    ---

    ## 8) (Image 8) Filter tidak konsisten (filter atas balik ke Semua)
    Fix state sync bug between filters + URL:
    Likely: updateFilters triggers router replace and rehydrates default values.

    Tasks:
    - Make filters single source of truth:
      Option A: state -> URL (debounced) and never overwrite state from URL unless first mount.
      Option B: URL -> state but only when URL changes externally, not during internal setState loop.
    - Ensure changing filter C does NOT reset filter A/B.
    - Add guard to prevent infinite sync:
      - compare next vs current before pushing
      - useRef flag `isSyncingRef` to avoid feedback loop
    Acceptance: ubah filter manapun tidak mereset filter lain, konsisten.

    ---

    ## 9) (Image 9) Rotate HP layout tidak 100%
    Fix responsive + viewport handling on orientation change:
    - Ensure main containers use `w-full min-w-0`
    - Avoid fixed widths based on initial `window.innerWidth`.
    - If using JS to measure width, add listener for `resize/orientationchange` and update state.
    - Ensure horizontal overflow hidden at page root, but allow intended scrollers.
    Acceptance: setelah rotate, layout tetap full width dan rapi (tidak kepotong/zoom aneh).

### [x] P3.3.16 - MOBILE ONLY FIXES (3 items) â€” do not affect desktop

    Rules:
    - Apply changes ONLY for mobile breakpoints (<= md).
    - Desktop behavior must remain unchanged.
    - No new heavy deps. Keep performance.

    ---

    ## 1) Detail page: Image MODAL must swipe left/right (NO icons)
    Current issue:
    Codex added left/right icons on main image. Thatâ€™s NOT desired.

    Requirement:
    - When user taps main image -> opens modal/lightbox.
    - Inside modal: user can swipe left/right on the big image to navigate.
    - NO left/right arrow icons in the modal (hide them on mobile).
    - Keep thumbnails strip if already exists.

    Tasks:
    1) Remove/disable arrow icons in the modal on mobile (CSS `hidden md:block` or conditional render).
    2) Add touch swipe handlers on the modal main image:
    - swipe left => next image
    - swipe right => prev image
    - must not block vertical scroll unless horizontal gesture detected
    - support pointer events (touch + mouse)
    3) Ensure tapping still closes/uses existing close button; no UX regression.

    Acceptance:
    - Mobile modal: swipe works, no arrow icons visible.
    - Desktop modal: existing arrows remain (if any).

    ---

    ## 2) Detail page: Quick specs row (Kondisi, Tahun, etc) needs left/right buttons on mobile (like desktop)
    Context:
    The horizontal quick specs row (chips/cards: Kondisi, Tahun, dll) on mobile should have visible left/right buttons (like desktop).

    Tasks:
    1) Identify the quick specs horizontal scroller section on car detail page.
    2) On mobile ONLY:
    - show small left/right overlay buttons to scroll the row container.
    - Clicking buttons scrolls container by ~70% width (smooth).
    - Buttons auto-hide/disable at edges (optional but preferred).
    3) Keep touch horizontal scroll still working.

    Acceptance:
    - Mobile: quick specs row shows left/right buttons and scrolls.
    - Desktop unchanged.

    ---

    ## 3) Sales public page: Landscape (rotate) filter section not responsive
    Issue:
    On mobile landscape, filter controls overflow / not 100% width / layout breaks.

    Tasks:
    1) Fix filter layout to be responsive in landscape:
    - Ensure container uses `w-full min-w-0`
    - Avoid fixed widths based on portrait
    - Use responsive grid:
      - portrait: 2 cols (or current)
      - landscape: 2â€“4 cols depending width (use CSS grid auto-fit/minmax)
    Example:
    `grid grid-cols-2 md:grid-cols-4 gap-3`
    OR
    `grid [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]`
    2) Ensure no horizontal page overflow:
    - page wrapper `overflow-x-hidden`
    - filter controls `min-w-0` so they shrink properly
    3) If any JS measures width once, update on `resize/orientationchange`.

    Acceptance:
    - Rotate to landscape on mobile: filter section fills width and stays aligned, no clipping/overflow.

    ---

    Output:
    - Diff + list files changed
    - Manual verify steps:
      - open detail -> tap image -> modal swipe works (no arrows)
      - quick specs row shows arrows + scroll
      - open sales public page -> rotate landscape -> filter responsive

    Done:
    - Mobile modal: swipe left/right works; arrow icons hidden on <=md (desktop arrows remain).
    - Mobile quick specs row: left/right buttons overlay for the horizontal scroller (desktop unchanged).
    - Mobile landscape sales filters: responsive auto-fit grid on <=md; desktop layout stays lg+. 

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.17 - PROMO PER MOBIL (BUSINESS+) + AUTO EXPIRE + PROMO SECTION (SUPER NGEBUT, SIMPLE, NO BUGS)

    Goal (meeting result):
    - Promo attached per car (NOT global banner).
    - Promo shows on listing + car detail.
    - Business: promo + strikethrough price (harga coret + harga promo).
    - Enterprise: all Business + countdown (start/end).
    - Promo can have end date; when expired:
      - badge promo disappears
      - promo price/strike disappears
      - car removed from Promo section
    - Promo section shows ONLY cars with active promo.
    - Sales card info shows "Promo Aktif: X" (count active promo cars).
    - Must be SUPER FAST (no blocking SSR, no heavy init), simple UX, no bugs.
    - Do NOT change existing user flow (insert/edit car still same, just add optional promo section).
    - Do NOT break existing pages, filters, SEO.

    Rules:
    - Keep UI style consistent (use existing components).
    - Promo fields optional; default OFF.
    - No webpush.
    - No schema-breaking changes; prefer additive fields only.
    - Avoid cron requirement; compute active promo by query/time check.

    ---

    ## A) DATA MODEL (minimal, additive)
    Add promo fields to Car (or car metadata table) with defaults null:
    - promoEnabled: Boolean (default false)
    - promoLabel: String? (e.g. "PROMO", "DISKON", "HARGA SPESIAL")
    - promoText: String? (short 1–2 lines)
    - promoPrice: Int? (or Decimal?)  // used for Business+ strikethrough pricing
    - promoStartAt: DateTime?         // optional; required visually for Enterprise countdown
    - promoEndAt: DateTime?           // optional; if past => inactive
    Add needed indexes for querying active promo (promoEnabled + promoEndAt).

    Acceptance:
    - Existing cars unaffected (promo off by default).
    - Migration safe.

    ---

    ## B) ACTIVE PROMO LOGIC (single source of truth)
    Implement helper `isPromoActive(car, now)`:
    Active if:
    - promoEnabled === true
    - AND (promoStartAt is null OR promoStartAt <= now)
    - AND (promoEndAt is null OR promoEndAt > now)
    Never throw on invalid dates.

    Use this everywhere:
    - listing badge
    - detail badge
    - promo section query/filter
    - promo count

    ---

    ## C) UI: INSERT/EDIT CAR — simple, not annoying
    Add a compact "Promo (Opsional)" section to Insert/Edit Car form:
    - Toggle: Aktifkan Promo (default OFF)
    When ON show fields:
    - Jenis Promo (dropdown of allowed labels)
    - Teks Promo (max length, helper text)
    - Harga Promo (number input) -> only visible/enforced for Business+ plans
    - Periode Promo:
      - Mulai (optional)
      - Berakhir (optional)
    Rules:
    - If end date set, validate end > start (if start exists).
    - If plan is Growth: hide entire promo section (or show upsell note) but do not block existing flow.
    - Saving car must remain same: only add promo fields if present.

    Acceptance:
    - User can ignore promo and save as before.
    - No new required fields.

    ---

    ## D) LISTING + DETAIL DISPLAY (lightweight, fast)
    Listing card:
    - If active promo:
      - show promo badge + promoText (small)
      - show price with strikethrough original + promoPrice (Business+)
    Detail page:
    - same promo display
    - Enterprise only: show countdown timer (lightweight, client-only component, no SSR blocking)

    Important performance rules:
    - No additional blocking fetch.
    - Promo fields included in existing car payload.
    - Countdown component must be dynamically imported or client-only and must not affect LCP.

    Acceptance:
    - Promo appears only when active.
    - Expired promo never shown.

    ---

    ## E) PROMO SECTION (active promo cars only)
    Existing "Promo" section must render cars that are currently active promo:
    - Filter by isPromoActive in query (preferred) OR filter in memory if already fetched.
    - Ensure expired promos disappear automatically without manual action.

    Add "Promo Aktif: X" in Sales info card:
    - X = count of active promo cars for that sales page.
    - Must be computed efficiently (single count query, cached).

    Acceptance:
    - Promo section always accurate.
    - Promo count accurate and fast.

    ---

    ## F) PLAN GATING (meeting)
    - Growth: no promo UI and no promo output.
    - Business: promo + strike price.
    - Enterprise: Business features + countdown using start/end.

    Implement gating based on user plan:
    - On dashboard edit form: show/hide promo section based on plan.
    - On public pages: only render promo if plan allows and promoActive.

    Acceptance:
    - No bypass from client-only checks; enforce server-side too.

    ---

    ## G) NO BUGS / EDGE CASES
    - Handle missing/invalid dates safely (no "Invalid time value").
    - PromoPrice must be <= original price if provided (warn but don’t crash; keep simple validation).
    - If promoEnabled true but fields empty: still allow save; display minimal badge only if label exists.
    - Ensure timezone: use server time consistently; avoid locale parsing.
    - Ensure filters remain consistent (do not reset other filters).

    ---

    ## H) SUPER NGEBUT REQUIREMENTS
    - Do NOT add new heavy dependencies.
    - Do NOT add additional blocking server fetches on page load.
    - Promo count query must be cached/revalidated (e.g. 30–60s).
    - Use skeletons for any async area; never infinite skeleton (always error state + retry).

    ---

    ## I) DELIVERABLES
    - Migration + Prisma updates
    - Helper `isPromoActive`
    - Dashboard insert/edit car UI updated (plan-gated)
    - Public listing + detail render promo (plan-gated)
    - Promo section query uses active promo filter
    - Sales card shows "Promo Aktif: X"
    - Verification checklist:
      1) Growth plan: no promo UI, no promo display
      2) Business: set promo + promoPrice + end date -> shows badge + strike; after end -> disappears everywhere
      3) Enterprise: countdown visible and accurate; expires hides promo + removed from promo section
      4) No console errors; no Invalid time value; no performance regression

    Done:
    - Added promo fields on `Car` (additive) + migration.
    - Added `isPromoActive` helper and used it for listing/detail rendering.
    - Dashboard car form: optional promo section (plan-gated).
    - Public sales listing + car detail: promo badge/text + strike price; enterprise countdown on detail.
    - Promo section now renders active promo cars only + sales shows `Promo Aktif: X`.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build` (will be clean after applying the migration)

### [x] P3.3.18 - Add promo display to car LISTING cards (Business+)
    Add promo display to car LISTING cards (Business+)

    Goal:
    - If a car has ACTIVE promo:
      - show promo badge on image
      - show original price strikethrough
      - show promo price as main price
    - If no promo or expired: current listing unchanged.

    Rules:
    - Use existing promo fields on Car.
    - Do NOT change card layout structure, only add conditional UI.
    - Must be fast (no extra fetch).
    - Must be bug-safe (expired promo auto hidden).

    Tasks:
    1) Create helper `isPromoActive(car, now)` (reuse everywhere).
    2) In listing card component:
      - If `isPromoActive(car)`:
        - Render promo badge overlay on image using `promoLabel`.
        - Render price section:
          - Original price (`priceOtr`) with strikethrough style.
          - Promo price (`promoPrice`) emphasized.
      - Else:
        - Render current single price as-is.
    3) Ensure promo fields are included in existing car list payload (no new API).
    4) Style:
      - Badge small, non-blocking image.
      - Price spacing tight (no card redesign).
    5) Guard:
      - If promoPrice missing or invalid -> treat as no promo.
      - If promo expired -> treat as no promo.

    Acceptance:
    - Listing shows badge + dual price only for active promo cars.
    - Expired promo disappears automatically.
    - Non-promo cars unchanged.
    - No performance regression.

    Output:
    - Files changed
    - Manual verify:
      - Promo active -> badge + strike + promo price
      - Promo expired -> normal price

    Done:
    - Listing `CarCard` now derives effective plan (prop or `car.sales.plan` + expiry) and only shows promo UI for Business/Enterprise.
    - Added promo badge overlay on listing images (uses `promoLabel`, fallback "PROMO").
    - Listing price now shows `priceOtr` (strike) + `promoPrice` (main) only when promo is active and promoPrice valid.
    - Brand/Area listing pages now pass sales plan metadata to `CarCard` via `car.sales`.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.19 - # SALES PAGE: Promo badge on LISTING + remove Promo section + shimmer badge (eye-catching)

    Goal:
    1) Promo must show on car cards in Sales public listing (not only car detail).
    2) Remove/hide the separate "Promo" section to avoid duplicate listings.
    3) Promo badge should have subtle shimmer animation (eye-catching) but MUST be lightweight.

    Rules:
    - Do NOT change existing flow/layout of cards; only add conditional promo UI + remove promo section.
    - Promo appears only if ACTIVE promo.
    - Must be fast: no extra fetch, no heavy libs, pure CSS animation.
    - Desktop + mobile both supported; no horizontal overflow.

    ---

    ## A) Single source of truth: active promo helper
    Create/reuse `isPromoActive(car, now)` used in listing + detail:
    Active if:
    - car.promoEnabled === true
    - AND (promoStartAt null OR <= now)
    - AND (promoEndAt null OR > now)
    - AND promoPrice is not null (for strike pricing)
    If promoLabel missing, fallback to "PROMO".

    ---

    ## B) Add promo UI to car listing cards (Sales public page)
    Where: component that renders each car card in sales listing.

    If `isPromoActive(car)`:
    1) Render promo badge overlay on top of image (corner).
    2) Render price area:
      - original priceOtr with strikethrough (secondary)
      - promoPrice as main bold price (primary)
    Else:
    - keep current single price display.

    Styling constraints:
    - Keep card style same; only adjust spacing minimally.
    - Badge must not cover important image center; place top-left/top-right with padding.
    - Ensure badge readable on image (bg + shadow).

    ---

    ## C) Shimmer promo badge (lightweight)
    Implement shimmer using CSS only (no libs):
    - Use pseudo-element `::after` with gradient moving across.
    - Respect reduced motion:
      - if `prefers-reduced-motion: reduce` => disable animation.
    - Animation should be subtle (2.0–2.8s linear/infinite).

    Example approach:
    - Badge container: `relative overflow-hidden`
    - Pseudo: `absolute inset-0 translate-x-[-150%]` animated to `translate-x-[150%]`
    - Use low opacity gradient so it’s not flashy.

    ---

    ## D) Remove Promo section on Sales page
    - Find the "Promo" section that lists promo cars separately.
    - Remove it entirely OR hide it (prefer remove) so there’s only ONE listing.
    - Keep "Promo Aktif: X" in sales info card if already implemented.

    ---

    ## E) Data requirements
    Ensure car listing payload includes promo fields:
    - promoEnabled, promoLabel, promoPrice, promoStartAt, promoEndAt
    No additional API calls.

    Done:
    - Sales public listing cards now show promo badge + strike price + promo price only for active promos (Business/Enterprise).
    - Added lightweight CSS shimmer animation for promo badge on Sales listing (respects `prefers-reduced-motion`).
    - Removed the separate Promo section from the Sales page to avoid duplicate listings (keeps existing "Promo Aktif: X" summary).

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

    ---

    ## Acceptance
    - Sales public car listing shows shimmer promo badge + strike original + promo price for active promos.
    - Car detail still shows promo (unchanged).
    - Promo section removed; no duplicate listing.
    - Expired promos automatically disappear everywhere.
    - No perf regression; no hydration errors; reduced-motion disables shimmer.

    Output:
    - Files changed list
    - Manual verify:
      1) Car with active promo appears with badge + dual prices in listing
      2) Expired promo car shows normal price
      3) Promo section is gone
      4) Check mobile + desktop + reduced motion

### [x] P3.3.20 - # Dashboard Notifications (Bell) + Deep Link Highlight + Mobile Responsive Tables

    Goal:
    - Bell shows notifications for BOTH: Form Leads (actionable) and WhatsApp Clicks (analytics).
    - Clicking a bell item navigates user to correct page/section and highlights the target row.
    - Mobile tables must be responsive (no clipped columns / unusable table).

    Rules:
    - No webpush.
    - Keep existing flow & routes, only add notification UX + responsive rendering.
    - No infinite skeleton; graceful error + retry.

    ---

    ## A) Notification model & counts
    1) Ensure notification items store:
    - type: "LEAD" | "WA_CLICK"
    - entityId: leadId or clickId
    - createdAt
    - isRead (or seenAt)
    2) Bell badge shows total unread across both types (or separate counts inside dropdown).

    3) Mark-as-read behavior:
    - When user clicks a bell item OR opens the corresponding page and the row is visible => mark that notification as read.
    - Update badge immediately (optimistic), then revalidate.

    Acceptance:
    - Badge decreases after click; not stuck.

    ---

    ## B) Bell dropdown -> deep link to exact row + highlight
    1) When user clicks a bell notification:
    - Navigate to:
      - Leads page for type LEAD
      - WhatsApp Clicks page for type WA_CLICK
    - Pass identifier via query params:
      - `/dashboard/leads?highlight=<leadId>`
      - `/dashboard/whatsapp-clicks?highlight=<clickId>`

    2) On target page:
    - Read `highlight` param on mount.
    - After data loads:
      - Scroll the row into view (smooth).
      - Temporarily highlight row (e.g. background pulse 2–3s), then fade.
    - If not found (filtered out), show a small toast: "Data tidak ditemukan" and clear highlight param.

    3) Mark notification read once highlight happens.

    Acceptance:
    - Click bell item => lands exactly on the row, row is visibly highlighted.

    ---

    ## C) Mobile responsive tables (Leads + WhatsApp Clicks)
    Current problem:
    Tables are not responsive on mobile; columns clipped.

    Implement responsive strategy:
    - Desktop (md+): keep table layout.
    - Mobile (<md): render as CARD LIST (recommended), not a squished table.

    Mobile card layout for each row:
    - Primary: Name / Event label
    - Secondary: Contact (if any), Car info, Source, Time
    - Status dropdown/button stays full-width
    - Action buttons (WhatsApp/Kontak) stack or inline with wrap
    - Keep Export button visible.

    Ensure:
    - No horizontal page overflow.
    - Filtering controls stack nicely on mobile.
    - Table wrapper uses `min-w-0` and cards use `w-full`.

    Acceptance:
    - Mobile view readable and usable (no clipped columns).
    - Desktop unchanged.

    ---

    ## D) Deliverables
    - Update bell dropdown UI to show two categories or mixed list with icons.
    - Add new page `/dashboard/whatsapp-clicks` if not exists.
    - Add highlight + scroll behavior to both pages.
    - Convert mobile rendering to card list for leads and whatsapp clicks pages.
    - Manual verify:
      1) New Lead notif -> click -> goes to Leads page, row highlighted, badge decreases
      2) New WA Click notif -> click -> goes to WA Clicks page, row highlighted, badge decreases
      3) Mobile: no clipped table, cards render nicely; filters work

    Done:
    - Bell dropdown shows unified notifications (Leads + WA clicks) with unread badge, mark-all-read, and deep links.
    - Added `/dashboard/whatsapp-clicks` (raw per-session click rows) for WA click deep links.
    - Highlight + scroll + auto-clear query param on both pages, and marks the corresponding notification read.
    - Leads table and WhatsApp clicks summary render as mobile card lists (desktop table unchanged).

    Checks:
    - `npm run prisma:generate`
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.21 - # Apply PROMO shimmer + promo badge/strike pricing in 3 places (no layout changes)

    Goal:
    1) Car detail page promo badge uses the SAME shimmer effect as listing badge.
    2) "Kendaraan lain dari sales ini" (related cars sidebar/section) also shows:
      - promo badge (shimmer)
      - original price strikethrough + promo price (if promo active)
    3) Must be lightweight (CSS only), no extra fetch, no bugs.

    Rules:
    - Do NOT redesign layouts; only add conditional promo UI.
    - Use ONE shared helper + ONE shared badge component to avoid inconsistency.
    - Respect `prefers-reduced-motion` (disable shimmer).
    - Promo shows ONLY when ACTIVE (meeting rules).

    ---

    ## A) Shared promo logic + components
    1) Create/reuse helper:
    `isPromoActive(car, now)`:
    - promoEnabled === true
    - AND (promoStartAt null OR <= now)
    - AND (promoEndAt null OR > now)
    - AND promoPrice != null
    Fallback label = "PROMO" if missing.

    2) Create reusable component:
    `<PromoBadge label />` with shimmer (CSS-only).
    - Use same style on all locations.
    - `reduced-motion` disables animation.

    ---

    ## B) Detail car page
    1) Find promo badge on detail car page.
    2) Replace with `<PromoBadge />` so shimmer applies.
    3) Ensure no new blocking fetch; use existing car payload.

    Acceptance:
    - Detail promo badge shimmers on mobile+desktop (unless reduced-motion).

    ---

    ## C) "Kendaraan lain dari sales ini" section
    1) Locate related cars list in car detail page (sidebar/section).
    2) Ensure related cars query/payload includes promo fields:
    - promoEnabled, promoLabel, promoPrice, promoStartAt, promoEndAt
    3) In each related car card:
    - If active promo:
      - show `<PromoBadge />` overlay (shimmer)
      - show original price strikethrough + promo price
    - Else: current price UI unchanged.
    4) Keep layout same; only minimal spacing adjustments.

    Acceptance:
    - Related cars show promo badge + strike pricing when active.
    - No duplicates, no layout break.

    ---

    ## D) Verification
    - Car with active promo:
      - Sales listing: shimmer badge + dual prices
      - Detail page: shimmer badge + dual prices
      - Related cars: shimmer badge + dual prices
    - Promo expired: badge + strike removed everywhere automatically
    - Prefers-reduced-motion: no shimmer animation
    - No performance regression, no new API calls.

    Output:
    - Files changed list
    - Manual verify steps for the 3 locations.

    Done:
    - Added shared `<PromoBadge />` (CSS shimmer, respects reduced motion) and reused it across listing/detail/related.
    - Car detail promo badge now uses the same shimmer effect.
    - "Kendaraan lain dari sales ini" now shows promo badge + strike pricing when promo active (Business/Enterprise), without changing layout.
    - Related cars query now includes promo fields (no extra fetch, same payload).

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.22 - # Tidy promo display in "Kendaraan lain dari sales ini" (inline, not overlay)

    Goal:
    - Move promo badge from image overlay to content area.
    - Place promo info directly under car title.
    - Show promo description text with small, subtle font.
    - Keep shimmer effect on promo badge.

    Rules:
    - Do NOT change card layout structure (image left, content right).
    - No overlay badge on image in this section.
    - Promo shows only if ACTIVE.
    - Keep everything lightweight.

    ---

    ## Tasks
    1) Locate "Kendaraan lain dari sales ini" card/list component.
    2) Remove promo badge overlay from image thumbnail in this section only.
    3) Under car title (e.g. "2013 HONDA JAZZ RS"):
      - Render `<PromoBadge />` inline (small size).
      - Place it directly below the title.
    4) Below the badge:
      - Render `promoText` using small, secondary text style.
      - Truncate to 1 line if long (ellipsis).
    5) Price area:
      - Keep original price strikethrough.
      - Keep promo price emphasized.
      - No spacing changes beyond minimal vertical gap.

    Styling guidance:
    - Promo badge: small, pill-style, shimmer enabled.
    - Promo text: muted color, small font (e.g. text-xs), not dominant.
    - Vertical spacing tight (title → badge → promo text → price).

    Acceptance:
    - Promo badge no longer overlaps image in this section.
    - Promo info looks clean and readable under title.
    - No layout jump or overflow.
    - Other sections (listing, detail) unchanged.

    Output:
    - Files changed list
    - Manual verify:
      - Promo active car shows badge + promo text under title
      - Non-promo car unchanged

    Done:
    - Removed promo badge overlay from the thumbnail image in the related cars section.
    - Moved `<PromoBadge />` (shimmer) to inline under the title, and added `promoText` (1-line clamp) below it.
    - Kept strike pricing + promo price styling and preserved the existing image-left/content-right layout.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.23 - # MOBILHUB - PROMO + LISTING + NOTIFICATION + CACHE CONSISTENCY (SUPER NGEBUT, NO BUGS)

    GLOBAL RULES (MANDATORY):
    - DO NOT change existing user flows (dashboard, sales page, edit car).
    - DO NOT redesign UI; only add conditional UI where specified.
    - Performance first: no extra blocking fetch, no heavy deps.
    - Responsive: desktop + mobile must be clean.
    - PromoEnabled is the SINGLE source of truth.
    - No infinite skeletons, no stale cache.

    ====================================================
    A) FIX: Promo badge missing on LIVE sales listing
    ====================================================

    Problem:
    Promo appears on car detail + sidebar, but NOT on sales listing in LIVE.
    Local works.

    Cause:
    Sales listing query/payload does not include promo fields.

    Tasks:
    1) Locate sales public listing data source (API / server action / prisma query).
    2) Ensure listing query includes ALL promo fields:
    - promoEnabled
    - promoLabel
    - promoText
    - promoPrice
    - promoStartAt
    - promoEndAt
    - priceOtr
    If using `select`, explicitly add these fields.
    3) Verify listing card receives promo fields (dev log once, then remove).

    Acceptance:
    - Sales listing LIVE shows promo badge + pricing same as local.

    ====================================================
    B) PROMO UI — LISTING, DETAIL, SIDEBAR (CONSISTENT)
    ====================================================

    Single source of truth:
    Create ONE helper used everywhere:
    `isPromoActive(car, now)`:
    - promoEnabled === true
    - AND (promoStartAt null OR <= now)
    - AND (promoEndAt null OR > now)
    - AND promoPrice != null

    Fallback promoLabel = "PROMO".

    Locations:
    1) Sales listing cards:
    - If active promo:
      - Show promo badge (overlay on image).
      - Show original price strikethrough.
      - Show promo price emphasized.
    - Else: existing UI unchanged.

    2) Car detail page:
    - Promo badge + pricing (existing behavior).
    - Apply SAME badge component.

    3) "Kendaraan lain dari sales ini":
    - NO overlay badge on image.
    - Place promo badge UNDER car title.
    - Below badge, show promoText (small font, 1-line truncate).
    - Show original price strikethrough + promo price.
    - Keep layout unchanged.

    ====================================================
    C) SHIMMER PROMO BADGE (LIGHTWEIGHT)
    ====================================================

    Requirements:
    - CSS-only shimmer (no libs).
    - Subtle animation (2–3s).
    - Respect `prefers-reduced-motion` (disable shimmer).

    Implementation:
    - Create reusable `<PromoBadge />` component with size variants.
    - Use same component everywhere (listing, detail, sidebar).

    ====================================================
    D) REMOVE PROMO SECTION (ANTI DUPLICATE)
    ====================================================

    Problem:
    Promo section duplicates listing and confuses users.

    Tasks:
    - Remove or fully hide the separate "Promo" section on sales page.
    - Promo should exist ONLY as a state on listing cards.
    - Keep "Promo Aktif: X" in sales info card if present.

    Acceptance:
    - Only ONE listing exists.
    - No duplicate promo cars.

    ====================================================
    E) EDIT CAR — DISABLE PROMO MUST CLEAR EVERYWHERE
    ====================================================

    Problem:
    After unchecking promo in dashboard, promo still appears publicly.

    Fix:
    1) On save when promo is disabled:
    Set ALL fields to null:
    - promoEnabled = false
    - promoLabel = null
    - promoText = null
    - promoPrice = null
    - promoStartAt = null
    - promoEndAt = null

    2) Ensure ALL UI uses `isPromoActive` and REQUIRES promoEnabled === true.
    No checks like `if (promoPrice)` alone.

    3) Cache invalidation:
    After successful update:
    - Revalidate public sales page.
    - Revalidate car detail page.
    - Revalidate related cars section.
    Use route revalidation or cache tags (preferred):
    - `sales:<salesId>`
    - `car:<carId>`

    Acceptance:
    - Disable promo → badge/pricing disappears EVERYWHERE without hard refresh.

    ====================================================
    F) PRISMA CONNECTION POOL TIMEOUT (SAVE EDIT CAR)
    ====================================================

    Problem:
    `Timed out fetching a new connection from the connection pool (limit: 1)`

    Fix:
    1) Ensure PrismaClient singleton in `lib/prisma.ts` (globalThis pattern).
    2) In edit/save flow:
    - Do NOT do parallel Prisma queries.
    - Do NOT update then call `findUnique()` again.
    - Use `update({ ..., select })` and return updated record directly.
    3) Avoid double-fetch from client after save.

    Acceptance:
    - Save edit car repeatedly without pool timeout.

    ====================================================
    G) NOTIFICATION BELL POPUP CUT OFF (DESKTOP + MOBILE)
    ====================================================

    Problem:
    Notification popup clipped by header/container.

    Fix:
    1) Render popup via Portal to `document.body` (or Radix Portal).
    2) Ensure high z-index (>= z-100).
    3) Handle collision & viewport bounds:
    - max-h: ~70vh
    - overflow-y-auto
    - max-w: `calc(100vw - 16px)`
    4) Remove/override parent `overflow-hidden` if clipping popup.

    Acceptance:
    - Popup fully visible on desktop & mobile (portrait + landscape).

    ====================================================
    H) NOTIFICATIONS → DEEP LINK + HIGHLIGHT
    ====================================================

    Behavior:
    - Bell shows notifications for:
      - Form Leads
      - WhatsApp Clicks
    - Clicking a notif:
      - Navigates to correct page.
      - Highlights the exact row.
      - Marks notification as read.

    Implementation:
    - Navigate with query:
      - `/dashboard/leads?highlight=<id>`
      - `/dashboard/whatsapp-clicks?highlight=<id>`
    - On page load:
      - Scroll row into view.
      - Temporary highlight (2–3s pulse).
      - Clear highlight param after.

    ====================================================
    I) MOBILE RESPONSIVE TABLES (LEADS + WA CLICKS)
    ====================================================

    Problem:
    Tables are unusable on mobile.

    Fix:
    - Desktop: keep table.
    - Mobile: render CARD LIST instead of table.
    Each card shows:
    - Primary label
    - Secondary info
    - Status/action buttons full-width
    - No horizontal overflow.

    Acceptance:
    - Mobile readable & usable.
    - Desktop unchanged.

    ====================================================
    FINAL ACCEPTANCE CHECKLIST
    ====================================================

    1) Promo appears consistently on:
    - Sales listing (LIVE)
    - Car detail
    - Related cars sidebar
    2) Promo shimmer works and respects reduced motion.
    3) Promo section removed.
    4) Disable promo clears it everywhere.
    5) No Prisma pool timeout on save.
    6) Notification popup not clipped.
    7) Bell → deep link + highlight works.
    8) Mobile dashboard tables responsive.
    9) No flow changes, no perf regression.

    Done:
    - Sales listing API explicitly includes all promo fields and uses cache headers that revalidate immediately (no stale UI after updates).
    - `isPromoActive` now enforces `promoEnabled === true` AND `promoPrice > 0` (single source of truth), used across listing/detail/related.
    - Edit car promo disable clears all promo fields (server-side guard) and revalidates public pages, reducing stale promo display.
    - Reduced Prisma connection pressure in edit-car by removing redundant ownership DB query.
    - Notification bell popup now renders via portal (no clipping), with high z-index and `max-h` scroll.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.24 - Fix: Promo fields persist visually after promo disabled (badge/price/desc still show)

    Symptom:
    If promo was previously filled (promoPrice/promoText), then user unchecks promo and saves,
    promo badge + promo price + promo desc still appear.

    Root cause options:
    - Update endpoint only sets `promoEnabled=false` but does NOT clear other promo fields.
    - UI renders promo based on promoPrice/promoText existence, not promoEnabled/isPromoActive.
    - Cache not updated, UI still shows stale car data.

    Tasks (must do all):

    1) Server-side: hard reset promo fields on disable
    In the car update handler/server action:
    - If promoEnabled is false (or promo toggle turned off), set:
      promoEnabled=false
      promoLabel=null
      promoText=null
      promoPrice=null
      promoStartAt=null
      promoEndAt=null
    Do it in the SAME update query (no separate calls).

    2) Client/UI: render promo ONLY via helper
    Create/confirm helper `isPromoActive(car, now)` MUST require:
    - car.promoEnabled === true
    - AND valid time window
    - AND promoPrice != null (for strike price)
    Then:
    - Badge: show only if isPromoActive
    - Promo desc: show only if isPromoActive (or if promoEnabled true + promoText exists, but recommended: tie to active)
    - Promo pricing: show only if isPromoActive
    Remove any checks like:
    - `if (car.promoPrice)` or `if (car.promoText)` without promoEnabled.

    3) Cache/state consistency after save
    After save success:
    - Update local state with returned updated car (so UI immediately reflects cleared fields).
    - Revalidate relevant caches/tags/routes (sales page + detail + related).
    - Ensure the update API returns the updated car including promo fields (now null).

    4) Verification
    - Create promo: set label/text/promoPrice -> appears in listing/detail/sidebar.
    - Disable promo -> immediately disappears everywhere (badge, strike, promo desc).
    - Refresh page -> still gone.
    - Re-enable promo -> works again.

    Output:
    - Files changed list
    - Steps to verify above.

    Done:
    - Enforced promo rendering via `isPromoActive` which requires `promoEnabled === true` AND `promoPrice > 0`.
    - Tag-based cache invalidation for car detail + related cars (`car:<id>`, `sales:<salesId>`) so disabling promo clears without waiting on `unstable_cache` TTL.
    - Car update/delete now calls `revalidateTag` + `revalidatePath` for both sales page and car detail.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.25 - Fix: Sales car listing still shows promo after promo disabled (detail page already correct)

    Symptom:
    - After disabling promo in dashboard, car detail shows no promo (correct)
    - Sales listing still shows old promo badge/price (stale)

    Goal:
    - Listing reflects latest promo state immediately after save.
    - No hard refresh needed.

    Tasks:
    1) Identify sales listing data caching method:
    - Next fetch revalidate
    - cache tags
    - unstable_cache
    - custom `data-cache.ts`
    - ISR page caching

    2) Ensure dashboard save invalidates BOTH:
    - car detail cache/tag
    - sales listing cache/tag for that sales
    Implement one consistent invalidation strategy:
    Option A (recommended): cache tags
    - Listing fetch uses `next: { tags: ["sales:<salesId>"] }`
    - Detail fetch uses `next: { tags: ["car:<carId>", "sales:<salesId>"] }`
    - After update: call
      - `revalidateTag("car:<carId>")`
      - `revalidateTag("sales:<salesId>")`

    Option B: route revalidation
    - `revalidatePath("/<salesSlug>")`
    - `revalidatePath("/car/<id>-<slug>")`

    3) If using custom `data-cache.ts`, add explicit `invalidate(key/tag)` call after save.
    - Ensure listing cache key includes salesId and is cleared on update.

    4) Verify listing query uses promoEnabled as truth:
    - Rendering must require `promoEnabled===true` via `isPromoActive`.
    - No leftover promo based on promoPrice/promoText alone.

    Acceptance:
    - Disable promo -> listing immediately hides badge/strike/desc.
    - No hard refresh required.
    - Detail and listing consistent.

    Output:
    - Files changed + verify steps (disable promo, check listing + detail).

    Done:
    - Public sales listing cars API now uses `Cache-Control: no-store` to prevent stale promo state after edits.
    - Sales listing client fetches now use `cache: "no-store"` (bypasses cached responses/session artifacts) so promo disable reflects immediately.

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.26 - Fix: WhatsApp Clicks must NOT be treated as Leads

    Problem:
    WA Click events currently appear in Leads list.
    This is wrong because WA Click has no customer contact and cannot be followed up.

    Goal:
    - Leads = actionable prospects only.
    - WhatsApp Clicks = analytics/event, separate section.

    Tasks:
    1) Identify where WA Click is created/logged.
    2) Stop inserting WA Click records into Leads table.
    3) Create or reuse a separate storage:
      - Table: `WhatsappClick` OR generic `EventLog` with type `WA_CLICK`.
    4) Update dashboard:
      - Leads page shows ONLY real leads (form / message-based).
      - Add new page/section: "WhatsApp Clicks".
      - Display fields: time, car (if any), source (listing/detail).
    5) Update counts:
      - Leads badge = count of real leads only.
      - WA Clicks count optional (analytics only).
    6) Migration (if existing data):
      - Do NOT delete old data.
      - Filter existing Leads list to hide entries with source = WA_CLICK.

    Acceptance:
    - Leads list contains only follow-up-able entries.
    - WA Clicks visible in its own analytics section.
    - No business flow broken.
    - No performance regression.

    Done:
    - Stop creating `Lead` records from `/api/leads/whatsapp-click` (WA clicks stay in `whatsapp_click` table + notification only).
    - Filter `source` prefix `WA_CLICK:` out of Leads list + dashboard stats preview + leads export (keeps old data, just hidden from Leads).

    Checks:
    - `npm run lint`
    - `npm test`
    - `npm run build`

### [x] P3.3.27 -  Move WhatsApp Clicks out of /dashboard/leads into dedicated page + move filters

  Goal:
  - /dashboard/leads shows ONLY actionable leads (form leads).
  - Remove WhatsApp Clicks section from /dashboard/leads completely.
  - Create/update dedicated page: /dashboard/whatsapp-clicks
  - Implement WhatsApp Clicks filtering on that page (entrypoint, unit, sorting/date if exists).
  - Keep existing flows and styling; no bugs; responsive.

  Rules:
  - No webpush.
  - No schema changes unless WhatsAppClicks table already exists (assume it does).
  - Desktop table ok; mobile must be responsive (cards).

  Tasks:
  1) Remove WhatsApp Clicks section from `/dashboard/leads`:
  - Delete UI block and any data fetching for WA clicks on leads page.
  - Leads page should fetch only leads endpoint.

  2) Create or finalize `/dashboard/whatsapp-clicks` page:
  - Title + description like screenshot.
  - Fetch grouped WA click data (group by entrypoint + unit) as current section did.
  - Add filters UI moved from leads:
    - Entrypoint dropdown (default "Semua")
    - Unit dropdown (default "Semua")
    - Apply button (or auto-apply)
  - Ensure filters work without resetting (single source of truth state).
  - Support sorting (optional if already existed).

  3) Routing + navigation:
  - Add sidebar item "WhatsApp Clicks" (or "WA Clicks") near Leads.
  - Ensure bell notification deep-links to this page for WA_CLICK type.

  4) Responsive:
  - Desktop: table layout as existing.
  - Mobile: render as cards (no clipped columns).

  5) Performance:
  - No blocking SSR; render shell instantly then client fetch.
  - No infinite skeleton: loading -> skeleton, error -> error+retry.

  Acceptance:
  - /dashboard/leads contains no WA clicks section anymore.
  - /dashboard/whatsapp-clicks shows WA clicks with filters that work.
  - Mobile responsive, desktop unchanged style.
  - No regressions on leads flow.

  Output:
  - Files changed list
  - Manual verify steps:
    1) Open leads page: only leads
    2) Open whatsapp-clicks page: filters visible + apply works
    3) Mobile: cards render properly

### [x] P3.3.27 -  Fix Edit->Save very slow + "Transaction API error: Unable to start a transaction in the given time"

    Goal:
    - Save should be fast (<1s typical) and reliable.
    - No user flow change (same form, same button).
    - Prevent double submit, reduce DB contention.
    - Avoid starting long transactions.

    Tasks:

    A) Identify write path
    1) Find the exact save implementation for edit car:
    - Is it using supabase-js (PostgREST Transaction API)?
    - Is it using Prisma?
    - Ensure ONLY ONE write stack is used (prefer Prisma for server-side).

    B) Make save ONE request + minimal writes
    2) Consolidate saves into ONE server route/server action:
    - Update Car with a single `update` call.
    - If promo disabled: set promoEnabled=false AND null all promo fields in same query.
    - Return updated Car from this update (do NOT call findUnique again).

    3) If images are updated:
    - Do NOT delete+reinsert all images on every save.
    - Diff images: only insert new ones, delete removed ones.
    - If no image changes, skip images queries entirely.
    - Avoid wrapping multiple operations in a single DB transaction unless absolutely required.
    - If you must use a transaction, keep it short (only necessary statements).

    C) Prevent duplicate submissions
    4) Client-side:
    - Disable Save button while saving.
    - Use an idempotency guard:
      - if (isSavingRef.current) return;
      - set isSavingRef.current = true; finally reset
    - Ensure onSubmit is not bound twice (button onClick + form onSubmit).
    - Ensure pressing Enter doesn’t trigger a second request.

    D) Reduce contention / pooling issues
    5) If Prisma is used:
    - Ensure Prisma singleton (`globalThis`) already.
    - Avoid Promise.all with Prisma in save path.

    6) If supabase-js is used for writes:
    - Move writes to Prisma OR ensure PostgREST call is single and small.
    - Do not do multiple PostgREST calls back-to-back during save.
    - Add retry with small backoff for this specific transaction-start error (max 1 retry).

    E) UX
    7) Show instant UI feedback:
    - On success: toast "Tersimpan" and update local state from returned updated car (no refetch storm).
    - On failure: show error and keep form values.

    Acceptance:
    - Clicking Save does not freeze; completes quickly.
    - No Transaction API error.
    - No duplicate save requests (verify network tab shows 1 request).
    - Promo disable works and immediately reflected.

    Output:
    - Files changed list
    - Verify steps: save 5x in a row, with/without promo, with/without image changes.

### [x] P3.3.28 - # DASHBOARD MUST BE SUPER NGEBUT + CONSISTENT (NO RANDOM SLOW/500) + PERF GUARDS FOR FUTURE

    Goal:
    - Dashboard navigation consistent fast (no random slow).
    - No more "Gagal memuat ringkasan (500)".
    - UI shell loads instantly; data hydrates progressively.
    - Future changes must NOT regress speed (add perf guards + budgets).

    Rules:
    - Do NOT change user flow or UI structure (only loading strategy + reliability).
    - No heavy deps.
    - No infinite skeleton; always show error+retry.
    - Prefer fewer requests, cached, deduped, parallelized safely.

    ---

    ## A) STOP RANDOM 500: Identify + fix failing endpoint
    1) Locate endpoint used for "Ringkasan" (dashboard summary).
    2) Add structured error handling in API:
    - wrap in try/catch
    - validate session + salesId early (401/403, not 500)
    - validate params (400, not 500)
    - return JSON error payload
    3) Add server logs (dev only):
    - endpoint name, salesId, timings, error stack
    4) Fix root cause (common):
    - Prisma pool limit/connection (singleton)
    - query assumes null fields
    - Promise.all + Prisma (limit 1) causing timeouts
    - date formatting "Invalid time value"
    - missing columns/migrations

    Acceptance:
    - Ringkasan endpoint never returns 500 for normal users.

    ---

    ## B) MAKE DASHBOARD FAST + CONSISTENT (architecture)
    1) Dashboard pages must NOT block on heavy SSR:
    - Render layout + skeleton instantly.
    - Move data fetch to client with SWR/ReactQuery (already using data-cache.ts? reuse).
    2) Reduce request storm:
    - Consolidate summary queries into ONE endpoint `/api/dashboard/summary`.
    - Inside endpoint use ONE Prisma connection and run queries sequentially if pool limited.
    - Return minimal fields only.

    3) Add caching + dedupe:
    - Client: SWR with `dedupingInterval` (10–30s) + `keepPreviousData`.
    - Server: cache tags or short revalidate (30–60s) for summary.
    - Ensure navigations reuse cached data and do not refetch repeatedly.

    4) Prefetch on navigation:
    - When sidebar hover/click, prefetch target route + prefetch critical APIs (idle).
    - Use router.prefetch + `requestIdleCallback` to warm cache.

    Acceptance:
    - Switching menus feels instant (shell immediate, data from cache).
    - No random slow spikes from repeated refetch.

    ---

    ## C) PRISMA RELIABILITY (must)
    1) Ensure Prisma singleton globalThis in `lib/prisma.ts`.
    2) Never create new PrismaClient per request/module.
    3) Avoid Promise.all with Prisma if connection limit is small.
    4) Add timeout-safe queries (select only needed fields, proper indexes).

    Acceptance:
    - No "connection pool timeout", no transaction start issues.

    ---

    ## D) DATA-CACHE HARDENING (no infinite skeleton)
    In `components/dashboard/data-cache.ts`:
    1) Include URL in HttpError message.
    2) For non-ok responses, read small `text()` for debugging (dev only).
    3) Ensure callers handle:
    - loading
    - error (render ErrorState + retry)
    - success
    NO pattern: `if (!data) return <Skeleton/>` without error branch.

    Acceptance:
    - If API fails, user sees retry button, not stuck.

    ---

    ## E) FUTURE-PROOF: PERF GUARDS (so updates never slow it down)
    Add "Performance Budget" + CI guard:
    1) Add simple Playwright (or Vitest) perf smoke:
    - Navigate /dashboard -> summary visible under X ms in dev/prod env (reasonable threshold).
    - Navigate to Cars/Leads -> no 500; no more than N requests.
    2) Add ESLint/code rule or checklist:
    - New dashboard feature MUST:
      - reuse existing endpoints
      - avoid extra blocking SSR
      - use cached fetch (tags/revalidate) or SWR
      - not add heavy libs
    3) Add lightweight instrumentation:
    - log server timings for key endpoints (summary, cars list, leads list) in dev.

    Acceptance:
    - Any new PR that makes dashboard slow fails perf guard.

    ---

    ## Output
    - Files changed list
    - Verify steps:
      1) reload dashboard 5x, no slow spikes
      2) switch menu 20x, always instant shell, no 500
      3) network: summary endpoint cached/deduped, no storms
      4) simulate API fail -> error state + retry works

### [X] P3.3.29 - IMPROVE SALES PUBLIC PAGE AND DASHBOARD

    You are Codex working on MOBILHUB (Next.js + Prisma). Goal: make FIRST LOAD of Public Sales Page and Dashboard VERY FAST while preserving existing caching (menus already fast after first load). Do NOT change business logic, output shape of existing endpoints, or UI behavior except speeding up initial render and deferring non-critical sections. Avoid risky refactors.

    HARD REQUIREMENTS
    - First load of public sales page must show car listing quickly (critical path). Non-critical widgets can load after.
    - Dashboard first load must be fast: show main table + key summary quickly. Non-critical charts/sections can load after.
    - Keep existing caching system and existing endpoints working unchanged.
    - Add timing instrumentation to identify slow parts. No console spam in production (guard by env).
    - Ensure DB queries are optimized: minimal select fields, avoid N+1, use proper indexes.
    - Ensure SSR/route rendering does not block on non-critical data.

    TASKS (DO ALL)

    A) Add "initial" endpoints (BFF style) to reduce round-trips on first load
    1) Public sales page:
      - Create route handler: /api/public/sales/[slug]/initial
      - Response should include only critical data needed to render above-the-fold immediately:
        { sales: {id, name, slug, photo, whatsapp, dealerName?}, cars: [...first page], totalCars, filtersMeta? minimal }
      - Keep response small; DO NOT include heavy relations unless needed for listing cards.
      - Must support existing filters/sort/pagination used on sales page. If page already uses query params, forward them.

    2) Dashboard:
      - Create route handler: /api/dashboard/initial
      - Response should include:
        { me: {id, role, salesId}, summary: {...minimal cards}, leadsFirstPage or carsFirstPage (whichever dashboard shows first), counts needed }
      - Respect role-based access (sales/admin). Use existing auth middleware/util.
      - Again: response small, minimal fields.

    B) Update pages to use initial endpoint for FIRST load only (preserve existing caching)
    1) Public Sales Page
      - On server render (or first client load), call the new /initial endpoint ONCE.
      - Render listing immediately from initial payload.
      - Defer non-critical sections (stats, testimonials, extra dealer info, recommendations) using lazy client fetch or Suspense boundary so they do not block first paint.
      - Keep existing caching hooks (SWR/React Query/etc). If currently it fetches multiple endpoints at mount, replace that with a single initial fetch + populate cache so subsequent navigations remain fast.

    2) Dashboard
      - Same pattern: one initial request for first render.
      - Defer non-critical sections.
      - Preserve current menu navigation behavior and cache.

    C) Parallelize and slim queries (Prisma)
    - Ensure any remaining multi-fetch is run via Promise.all, not serial awaits.
    - For listing queries, use Prisma select to fetch only needed fields for cards:
      id, title/model/year, price, promoActive/promoPrice, coverImage, mileage, transmission, fuel, city, createdAt, updatedAt, status, etc.
    - Avoid include of large nested relations if not displayed above the fold.
    - If counts are needed, compute in parallel and/or within a prisma.$transaction.

    D) DB Indexes (safe migration)
    - Add/verify indexes for the most common where/orderBy on first load:
      - Car: salesId, isPublished/status, createdAt, updatedAt, price, brandId/modelId if used
      - Lead: salesId, createdAt, status
      - Any promoActive field if filtered/sorted
    - Create a Prisma migration adding @@index where missing. Keep it minimal. No destructive changes.

    E) Add request timing instrumentation (dev + staging only)
    - Add a small utility to measure:
      - total handler time
      - db query time segments (at least around main queries)
    - Log only when process.env.NODE_ENV !== 'production' OR a specific flag (e.g. DEBUG_PERF=1).
    - Include route name and durations in ms.

    F) Guardrails
    - Do NOT change existing endpoints response shapes.
    - Do NOT remove caching; only prefill it.
    - Do NOT introduce new dependencies unless absolutely necessary.
    - Ensure no hydration mismatch: avoid Date.now/random in SSR output.
    - Handle errors gracefully: if initial endpoint fails, fallback to existing fetch flow (so no blank page).

    DELIVERABLES
    1) New route handlers:
      - /api/public/sales/[slug]/initial
      - /api/dashboard/initial
    2) Updated Sales Page and Dashboard data loading strategy:
      - first load uses initial payload, others keep cached behavior
    3) Prisma query improvements (select minimal, transaction/parallel)
    4) Prisma migration with indexes if needed
    5) Perf logs in dev/staging, guarded in prod
    6) Confirm with code comments where critical path ends and deferred sections start

    When finished, provide a short checklist in code comments explaining how to verify:
    - First load faster (measure TTFB + first paint)
    - Subsequent navigation still fast
    - No 500 errors introduced

### [x] P3.3.30 - RE IMPROVE SALES PAGE AD DASHBOARD
    You are Codex. MOBILHUB already has caching and initial endpoints, but FIRST LOAD is still slow and sometimes shows "An error occurred". We are soft-launching Jan 2026. Implement EXTREME FAST LOAD with ZERO BUGS. NO risky refactors. Preserve existing business logic. Keep existing endpoints intact. Only add safe performance + resilience layers.

      TOP PRIORITIES
      1) First page view must render FAST even on cold start (no waiting for heavy data).
      2) Eliminate "An error occurred" by adding robust error boundaries + fallbacks.
      3) Keep subsequent navigation fast (do not break existing caching).
      4) Add precise performance instrumentation to identify the real bottleneck (server + client), but guard logs in prod.

      SCOPE
      - Public Sales Page (the one users open first)
      - Dashboard initial page
      - Their related route handlers / server actions
      - Prisma DB access

      DO THIS IN ORDER

      PHASE 1 — STOP THE BLEEDING (NO MORE "An error occurred")
      A) Add global and route-level error handling:
      - Add/ensure `app/error.tsx` exists and shows a friendly UI with a retry button.
      - For Sales Page route segment: add `error.tsx` + `loading.tsx`.
      - For Dashboard route segment: add `error.tsx` + `loading.tsx`.
      - Wrap client components that fetch with ErrorBoundary (if needed) and show skeleton placeholders instead of throwing.

      B) Make initial data fetch NEVER crash the page:
      - Any server fetch for initial payload must be inside try/catch.
      - On failure, return a minimal safe payload (sales profile only + empty cars array) and render UI that still works.
      - Client can then retry fetching cars in background.

      C) Ensure route handlers NEVER throw unhandled errors:
      - All /initial route handlers must return a JSON with `{ ok: boolean, data?:..., error?: {code,message} }` and proper status code.
      - Pages must handle ok=false gracefully (render minimal + background retry).

      PHASE 2 — EXTREME FAST FIRST PAINT (CRITICAL PATH ONLY)
      Goal: show header + shell + skeleton + “first items” ASAP, then hydrate & fill rest.

      A) Public Sales Page:
      1) Make the route render immediately with a lightweight shell:
      - Render sales header (name/photo/whatsapp) from a FAST source:
        - If possible: cache it aggressively (see PHASE 3).
      - Render listing skeleton immediately (no blocking).
      2) Load cars list AFTER first paint:
      - Use a client fetch that starts immediately after mount (or use Suspense streaming if already set up).
      - But DO NOT block initial HTML on cars query.
      3) If SEO requires SSR cars:
      - SSR only the FIRST 6-8 items (tiny payload) and defer the rest to client pagination/infinite load.
      - Ensure SSR query is strict `select` minimal fields.

      B) Dashboard:
      1) Render dashboard shell immediately:
      - Sidebar/topbar + skeleton cards + skeleton table
      2) Load summary + first table data after mount (or via streaming):
      - DO NOT block initial HTML on heavy counts/charts.
      - Defer charts entirely to client and lazy load component.

      PHASE 3 — SERVER & EDGE CACHING THAT ACTUALLY WORKS (EXTREME)
      We need caching that survives cold starts and reduces DB hits on first request.

      A) Add short-lived server cache (in-memory) for hottest endpoints
      - Implement a tiny in-memory TTL cache utility (Map with expiry).
      - Cache keys:
        - sales profile by slug (TTL 5-10 minutes)
        - first page cars list by (slug + filters + sort + page=1) (TTL 30-90 seconds)
        - dashboard summary by (userId/role/salesId) (TTL 30-60 seconds)
      - IMPORTANT: This is a best-effort cache; must not break correctness. If stale, acceptable within TTL.

      B) Add HTTP caching headers for public initial endpoint
      - For `/api/public/sales/[slug]/initial` and any public list endpoint:
        - Set `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`
      - For dashboard (private):
        - `Cache-Control: private, no-store` (unless you already have safe per-user caching); keep safe.

      C) Next.js fetch caching correctness
      - For public SSR fetch:
        - Use Next.js `fetch` with `{ next: { revalidate: 60, tags: [...] } }` where safe.
      - Use `revalidateTag` only if already used safely; otherwise skip.

      PHASE 4 — PRISMA/DB SPEED (ELIMINATE HEAVY QUERIES)
      A) Ensure Prisma client singleton + connection reuse:
      - Confirm prisma client is global singleton in dev and prod.
      - No new PrismaClient per request.

      B) Make the “first load queries” minimal:
      - Replace any `include` with `select`.
      - For cars listing: only fields needed for cards.
      - Avoid `count()` if not strictly needed for first paint; defer total count to background.
      - Run parallel: data + (optional) count in Promise.all or prisma.$transaction.

      C) Add missing indexes safely:
      - Ensure indexes exist for the exact WHERE/ORDER BY used on first load:
        - Car(salesId), Car(isPublished/status), Car(createdAt), Car(updatedAt), Car(price)
        - Lead(salesId), Lead(createdAt), Lead(status)
      - Add Prisma migration with only indexes.

      PHASE 5 — CLIENT PERFORMANCE (REDUCE JS + WATERFALLS)
      A) Reduce JS on first route:
      - Ensure big components are dynamically imported (charts, sliders, heavy sections).
      - Remove any unnecessary client-only dependencies from the initial route component.

      B) Avoid double fetching:
      - Ensure there is exactly ONE initial fetch trigger after mount (not multiple useEffects).
      - If using React Query/SWR: set `staleTime` high and `refetchOnWindowFocus=false` for initial lists.

      C) Images:
      - First view image(s) should use next/image with:
        - `priority` for hero/profile only
        - For car cards: set proper sizes + avoid huge images
      - Add `preconnect`/`dns-prefetch` for image CDN if applicable.

      PHASE 6 — INSTRUMENTATION (FIND REAL BOTTLENECK IN 1 DEPLOY)
      Add a tiny perf logger (guarded):
      - Server: log duration for:
        - route render start -> HTML ready
        - initial endpoint total time
        - Prisma query durations (wrap the critical queries)
      - Client: measure:
        - time to first skeleton paint (should be ~instant)
        - time to cars data filled
      - Guard logging with `DEBUG_PERF=1` so production users not spammed.

      PHASE 7 — HARDENING
      - Add timeouts for fetch calls (AbortController) so a stuck request doesn’t block UI.
      - Implement retry with backoff for client fetch (max 2 retries).
      - Ensure no hydration mismatch: remove Date.now/Math.random from SSR output.

      DELIVERABLES
      1) Sales Page:
      - Immediate shell + skeleton (no blocking)
      - Cars fill async after mount OR SSR only first 6-8 items then async rest
      - No crashes; graceful fallback on initial failures
      2) Dashboard:
      - Immediate shell + skeleton
      - Async load summary/table
      - No crashes
      3) TTL server cache utility and usage where safe
      4) HTTP caching headers for public initial endpoint
      5) Prisma query slimming + indexes migration if needed
      6) Perf instrumentation behind DEBUG_PERF=1
      7) Short verification checklist in comments:
      - cold start first load shows shell instantly
      - cars appear within <1s typical (depends on DB)
      - no "An error occurred"
      - subsequent navigation stays fast

      IMPORTANT CONSTRAINTS
      - Do not break existing API response shapes; add new response wrapper only for /initial if page already uses it.
      - No big refactor. Avoid changing routing structure.
      - If something fails, fallback to skeleton + background retry; never crash the page.

      Now implement.

### [X] P3.3.31 - ONLY fix the two missing counts on Public Sales Page header
    You are Codex. ONLY fix the two missing counts on Public Sales Page header:
    1) "Unit tersedia"
    2) "Promo aktif"
    Everything else is already fast and correct. DO NOT change anything else. No refactors. No changes to other endpoints, caching flows, UI sections, or listing logic.

    CURRENT ISSUE
    - The page loads fast, but the numbers for "Unit tersedia" and "Promo aktif" do not appear (stuck empty / never set).
    - We must make these counts reliably show up.

    HARD RULES
    - Touch only the minimal files required for these two counts.
    - Do not modify existing listing fetch, filters, sorting, or other UI.
    - Do not change existing caching behavior for anything else.
    - Counts must fail gracefully: if error, show "-" and retry once; never crash the page.

    TASKS

    A) Locate where those two header cards read their values
    - Identify the component that renders:
      - Unit tersedia (count)
      - Promo aktif (count)
    - Identify the state/props used for these values and why they stay empty (common causes: fetch not triggered, wrong endpoint, wrong field path, ok/data mismatch, effect dependency bug, SSR/client mismatch).

    B) Implement a dedicated, reliable counts fetch ONLY for these two values
    - Use a single lightweight request:
      GET /api/public/sales/[slug]/counts   (preferred)
      OR if it already exists: use the existing endpoint that returns these counts.
    - Ensure the response parsing matches the actual response shape:
      Example expected parsing:
        if (res.ok && json.ok) setCounts(json.data)
    - Fix any mismatch like reading json.totalUnits instead of json.data.totalUnits.

    C) Ensure fetch actually runs exactly once per slug
    - Use useEffect with dependency [slug] (or salesSlug).
    - Add an AbortController to prevent setting state after unmount.
    - Prevent double fetch loops (do not include counts in dependency array).

    D) Render behavior
    - Default UI shows skeleton/placeholder while loading.
    - When loaded, show numbers.
    - If error: show "-" and automatically retry once after 500–1000ms.
    - DO NOT show global error or "An error occurred".

    E) Data correctness (VERY IMPORTANT)
    - Unit tersedia must match the same conditions used for listing visibility:
      - same salesId/slug
      - same published/active/status conditions (use the exact same “available” criteria already used by listing endpoint, but implemented as COUNT, not fetching rows).
    - Promo aktif must count ONLY cars where promo is active (use promoActive boolean / official flag). Do not infer from promoPrice unless that is the single source of truth.

    F) Minimal backend change (ONLY if needed)
    - If /counts endpoint does not exist or returns wrong shape, add/fix ONLY that endpoint:
      Route: /api/public/sales/[slug]/counts
      Return:
        { ok: true, data: { totalUnits: number, promoActive: number } }
      On error:
        { ok: false, data: { totalUnits: 0, promoActive: 0 }, error: { code, message } }
    - Do not touch other routes.

    G) Add 1 small debug log behind flag (temporary)
    - If process.env.NEXT_PUBLIC_DEBUG_COUNTS === '1'
      console.log('[counts]', { slug, data })
    - This is ONLY for debugging and must be guarded by env so it’s silent by default.

    DELIVERABLE
    - The two counts must appear reliably on the Sales Page header after deploy.
    - No other code path changes.
    - Provide short notes in comments:
      - where counts are fetched
      - response shape expected
      - retry behavior

### [x] P3.3.32 - Make SALES DASHBOARD EXTREME FASTEST LOAD for ALL MENUS / ALL ROUTES in dashboard. No visible loading, no lag, no intermittent slowness. Desktop + mobile must feel instant.

      You are Codex working on MOBILHUB.

      ONE-SHOT FINAL TASK:
      Make SALES DASHBOARD EXTREME FASTEST LOAD for ALL MENUS / ALL ROUTES in dashboard.
      No visible loading, no lag, no intermittent slowness. Desktop + mobile must feel instant.
      This includes EVERY dashboard menu/route (current and future): overview, cars, leads, whatsapp clicks, notifications, profile, settings, analytics, etc.

      ABSOLUTE RULE (NON-NEGOTIABLE):
      - DO NOT MODIFY ANYTHING related to Public Sales Page (public routes/components).
      - Do not touch folders: components/public/**, app/(public)/**, app/sales/** or equivalents.
      Sales Page is already fast and MUST remain unchanged.

      MUST INCLUDE FIXES (DO NOT SKIP):
      1) Stop save actions from triggering revalidatePath("/") or any GLOBAL dashboard revalidation causing massive refetch.
      2) Fix any overview/summary query full-table scans by adding correct indexes and rewriting queries to hit indexes.
      3) Fix cold start / DB connection pooling issues for serverless production.
      4) Ensure dashboard is EXTREME FAST on MOBILE (slow CPU + slow network).
      5) Ensure ALL menus are fast AND consistent when switching between them.

      GOAL
      - Any dashboard menu click should be instant: render shell immediately, then fill data without blocking.
      - No request waterfall, no duplicate fetching, no global refresh storms.
      - Actions (save/update) must be fast and must only update narrow caches.
      - Add instrumentation to locate the top bottlenecks across all routes.

      ────────────────────────────────
      PHASE 0 — SAFETY GUARDRAILS + SCOPE CONTROL
      ────────────────────────────────
      - Add "DO NOT TOUCH SALES PAGE" comment + ensure no edits outside dashboard scope.
      - Restrict edits to:
        app/dashboard/**, components/dashboard/**, api/dashboard/**, server/dashboard/**, lib/** (dashboard only), prisma schema/migrations, env docs.

      ────────────────────────────────
      PHASE 1 — GLOBAL PERF INSTRUMENTATION (ACROSS ALL DASHBOARD ROUTES)
      ────────────────────────────────
      Add DEBUG flags (off by default):
      - Server: process.env.DEBUG_DASH_PERF === '1'
      - Client: process.env.NEXT_PUBLIC_DEBUG_DASH_PERF === '1'

      1) Server instrumentation:
      - Wrap every dashboard route handler/server action/API with timing logger.
      - Log: route name, total ms, and DB query segment ms (at least around the main queries).

      2) Client instrumentation:
      - Measure route transitions: click -> shell render -> data filled.
      - Log per-route timings when flag enabled.

      IMPORTANT: no logs unless flags enabled.

      ────────────────────────────────
      PHASE 2 — DASHBOARD-WIDE INSTANT SHELL PATTERN (ALL MENUS)
      ────────────────────────────────
      Implement a universal rule:
      - Every dashboard page must render layout + skeleton instantly.
      - No dashboard page is allowed to block initial render waiting for DB/network.
      - Data must fill async.

      Implementation details:
      - Ensure each route has loading.tsx (route-level) with skeleton matching final layout.
      - Ensure each route has error.tsx that never breaks the whole dashboard; show inline retry.

      MOBILE-SPECIFIC:
      - Skeletons must be lightweight (no heavy animations).
      - Avoid layout shifts; stable heights.

      ────────────────────────────────
      PHASE 3 — ONE SOURCE OF TRUTH CACHE (APPLIES TO ALL MENUS)
      ────────────────────────────────
      Standardize data fetching for dashboard:
      - Use ONE cache system consistently (React Query OR SWR OR existing system).
      - Increase staleTime for dashboard data (menus must not refetch on every navigation).
      - Disable refetchOnWindowFocus for heavy queries.
      - Use keepPreviousData for lists.
      - Use cache prefill from initial payload.
      - Prevent duplicate requests for same key across menus.

      Add a central "DashboardDataProvider" (or equivalent) that:
      - Fetches me + sales context once
      - Provides salesId/userId to all menus
      - Primes cache with initial payload
      Do NOT refactor business logic; only centralize repeated fetch to stop duplication.

      ────────────────────────────────
      PHASE 4 — ROUTE PREFETCH FOR ALL MENUS (INSTANT NAV)
      ────────────────────────────────
      - On dashboard layout mount, prefetch the most used menus (top 5-7) using router.prefetch.
      - Also prefetch data keys for those routes (lightweight) to warm cache.
      - Avoid spamming: throttle and cap concurrency (e.g. 2 at a time).
      - When user hovers a menu item, prefetch that route + its data.

      MOBILE-SPECIFIC:
      - Prefetch should be adaptive: on slow network, prefetch only routes, not data heavy payloads.

      ────────────────────────────────
      PHASE 5 — ELIMINATE WATERFALLS & HEAVY QUERIES (ALL MENUS)
      ────────────────────────────────
      For EACH dashboard menu route:
      A) Identify its data requests
      B) Remove serial awaits (Promise.all / prisma.$transaction)
      C) Convert heavy findMany/includes to minimal select fields
      D) Paginate all lists (never fetch all rows)
      E) Defer non-critical sections (charts/analytics) behind dynamic import and load after first paint

      Create a rule in code:
      - Every DB query must include salesId/user scope filter.
      - No unbounded queries.

      ────────────────────────────────
      PHASE 6 — ACTIONS (SAVE/UPDATE/DELETE) MUST NOT CAUSE GLOBAL REFRESH
      ────────────────────────────────
      For ANY dashboard mutation action (edit/save mobil, update lead, change status, profile update, settings):
      - REMOVE:
        revalidatePath("/")
        revalidatePath("/dashboard") broadly
        router.refresh() that reloads everything
        broad revalidateTag invalidating many resources

      REPLACE with:
      - Narrow invalidation by entity:
        revalidateTag(`car:${carId}`)
        revalidateTag(`lead:${leadId}`)
        revalidateTag(`cars:list:${salesId}`)
        revalidateTag(`leads:list:${salesId}`)
      (Use tags/keys only if your system supports it; otherwise rely on client cache update.)

      Client behavior after mutation:
      - Instant success UI
      - Optimistic cache update for the affected entity and list
      - Optional background revalidate ONLY that specific key, not global.

      This rule must apply to ALL menus/actions.

      ────────────────────────────────
      PHASE 7 — OVERVIEW/SUMMARY FULL SCAN + INDEX FIX (GLOBAL)
      ────────────────────────────────
      - Find any dashboard summary queries doing full scans (not only overview).
      - Rewrite to use indexed counts with tight where (salesId + status + time range).
      - Add minimal Prisma indexes that match real WHERE/ORDER BY patterns:
        Lead: @@index([salesId, createdAt]), @@index([salesId, status]), @@index([salesId, status, createdAt])
        Car: @@index([salesId, status]), @@index([salesId, createdAt]), @@index([salesId, updatedAt]), @@index([salesId, promoActive]), @@index([salesId, status, promoActive])
        Notifications: @@index([userId, createdAt]) if used
        WhatsappClick (if exists): @@index([salesId, createdAt]) etc.

      Add migration indexes ONLY. No destructive changes.

      Add short TTL server cache for:
      - summary cards
      - top-level counts
      TTL 30–60s.

      ────────────────────────────────
      PHASE 8 — COLD START + DB POOLING (PRODUCTION CRITICAL)
      ────────────────────────────────
      A) PrismaClient singleton (globalThis pattern) to prevent new client per request.
      B) Use pooled DB connection URL for serverless:
      - Document env variables clearly (POOLED vs DIRECT).
      - Ensure production uses pooled.
      C) Reduce cold start impact:
      - No dashboard route should block first paint on DB.
      - Keep server handlers minimal; heavy parts deferred.
      D) Optional warmup endpoint (secured):
      - /api/internal/warmup with secret token
      - runs SELECT 1 + primes summary cache
      - document how to hook cron (if exists), but do not require it.

      ────────────────────────────────
      PHASE 9 — MOBILE HARDENING (APPLIES TO ALL MENUS)
      ────────────────────────────────
      - Reduce JS bundle on dashboard entry:
        - dynamic import heavy components (charts, big tables, editors)
      - Avoid expensive computations on mount
      - Ensure next/image sizes to prevent large downloads
      - Prefer smaller JSON payloads (remove unused fields)
      - Avoid re-render storms: memoize heavy components, use stable props, avoid state updates in render.

      ────────────────────────────────
      PHASE 10 — HARDENING (NO BUGS)
      ────────────────────────────────
      - Every route has error boundary that shows inline retry, not full crash.
      - All fetches use AbortController.
      - Prevent setState after unmount.
      - No hydration mismatch.
      - No intermittent 500: handle backend errors gracefully with safe fallbacks.

      ────────────────────────────────
      DELIVERABLES
      ────────────────────────────────
      1) ALL dashboard menus/routes render instant shell and fill data fast.
      2) Consistent fast route switching (no random slowness).
      3) All mutations do narrow cache updates; no global refresh/revalidate.
      4) Full-scan queries eliminated; correct indexes added.
      5) Cold start mitigated (singleton + pooled DB config + optional warmup).
      6) Mobile performance optimized (low CPU + slow network).
      7) Sales Page untouched.

      FINAL VERIFICATION (required comments/checklist)
      - Click through EVERY menu: instant shell, no visible loading
      - Mobile throttling: still instant shell, responsive taps
      - Save/update in any menu: no mass refetch, no lag
      - No 500 errors, no global "An error occurred"
      - Sales Page unchanged

### [x] P3.3.33 - Fix timezone bug for promo start/end time on dashboard car promo.

      BUG:
      User inputs promo start time 02:30 PM (local, WIB UTC+7).
      After save and edit, it shows 09:30 PM (+7 hours).
      Time must match real local time consistently.

      REQUIREMENTS:
      - Do NOT touch public sales page.
      - Fix ONLY promo date/time handling.
      - All promo time calculations must match real-world time.
      - No breaking changes.

      RULE:
      - Store all DateTime in DB as UTC.
      - Convert to/from local timezone at the UI boundary.

      TASKS:

      1) Frontend (save promo):
      - When user selects date + time, generate an ISO string WITH timezone offset.
        Example: 2025-01-20T14:30:00+07:00
      - OR explicitly convert local time to UTC before sending to backend.

      2) Backend (API/server action):
      - Accept ISO datetime string.
      - Convert to Date object.
      - Ensure Prisma stores it as UTC (default behavior).
      - Do not assume incoming time is UTC unless explicitly marked with Z.

      3) Frontend (edit promo):
      - When loading promoStart/promoEnd from backend:
        - Treat it as UTC
        - Convert to local timezone before setting form input values.
      - Ensure time picker always reflects local time correctly.

      4) Validation:
      - Promo time comparison (now vs start/end) must use the same reference (UTC).
      - Never compare local Date to UTC Date without normalization.

      5) Optional safety:
      - Add helper utils:
        - toUTC(dateLocal)
        - fromUTC(dateUTC)
      - Add comments documenting timezone flow.

      DELIVERABLE:
      - Input 02:30 PM → save → edit → still 02:30 PM.
      - Promo active logic respects real time.
      - No regression on other date/time fields.

### [x] P3.3.34 - STRICT PATCH ONLY: Fix promo badge correctness (schedule + cache) on Sales Page.
    You are Codex. STRICT PATCH ONLY: Fix promo badge correctness (schedule + cache) on Sales Page.
    User requirement: DO NOT change anything else. Do not refactor. Do not touch unrelated files. Minimal diff.

    SCOPE LOCK (MUST OBEY)
    You may ONLY edit files that are directly involved in promo fields / promo badge decision / promo API payload.
    You are FORBIDDEN to change:
    - any Sales Page UI markup/layout/styling beyond switching which boolean/field is used (if needed).
    - any dashboard performance, navigation, caching, or other features.
    - any other endpoints unrelated to promo.
    - any database schema unrelated to promo.

    Allowed changes ONLY:
    1) promo active computation (promoActive + promoStart/promoEnd window)
    2) promo-related cache invalidation (ONLY for promo updates)
    3) promo-related API payload fields

    PROBLEM
    Promo badge can appear before promoStart or remain stale due to caching after editing promo schedule.

    REQUIRED BEHAVIOR (CANONICAL)
    Promo badge should show IFF:
    - promoActive === true
    - if promoStart exists: now >= promoStart
    - if promoEnd exists: now <= promoEnd
    All comparisons must be correct and consistent (UTC safe).
    This must be true immediately after saving promo edits.

    IMPLEMENTATION (MINIMAL)
    A) Add/ensure a single boolean field computed on the server for each car in sales listing payload:
    - name: promoIsActiveNow
    - computed at request time (NOT cached long-term as a static field)
    Logic:
      if !promoActive => false
      now = new Date()
      if promoStart && now < promoStart => false
      if promoEnd && now > promoEnd => false
      else true

    B) Ensure badge uses promoIsActiveNow (data-only change)
    - Do not change any HTML/CSS structure.
    - Only replace the condition used to show badge with promoIsActiveNow.
    - If sales page already has a promo condition, update just that line.

    C) Fix promo cache staleness after saving promo schedule (ONLY promo-related invalidation)
    - Locate the dashboard save promo action/endpoint.
    - After successful save, invalidate ONLY the relevant cache keys/tags:
      - the saved car detail: car:${carId}
      - the sales listing for that salesId/slug: salesCars:${salesId} (or the existing equivalent key)
    - DO NOT invalidate "/" or global paths.
    - If using custom TTL Map cache: delete only those keys.
    - If using Next revalidateTag: call only those tags.

    D) Add temporary debug behind env flag (must be off by default)
    - If process.env.DEBUG_PROMO === '1':
      log { carId, nowISO, promoActive, promoStartISO, promoEndISO, promoIsActiveNow, cacheInvalidated:[...] }
    No logs otherwise.

    TEST CASES (must satisfy)
    1) Set promoStart to 1 minute in the future => badge MUST NOT show until time passes.
    2) Set promoStart to past and promoEnd to future => badge shows.
    3) Set promoEnd to past => badge hides.
    4) After saving promo, refresh sales page immediately => state is correct (no stale).

    DELIVERABLE
    - Provide a minimal diff touching ONLY promo-related files/lines.
    - Confirm no other behavior changed.

### [x] P3.3.35 - Implement dashboard notifications for new Lead and WhatsApp Click with unread badge count, click-to-navigate, and row highlight. 

      MUST NOT slow down dashboard (already fast). DO NOT refactor unrelated code. Keep existing performance and caching.

      CURRENT STATE / ISSUE
      - Bell dropdown shows "Gagal memuat notifikasi".
      - Desired behavior:
        1) Bell icon shows red badge with unread count (e.g. 2).
        2) Dropdown lists unread notifications (Lead or WA Click).
        3) Clicking one notification:
          - immediately decreases badge count (optimistic) e.g. 2 -> 1
          - navigates to the correct menu/section (Leads or WA Click)
          - auto-scrolls to the specific row and highlights it so user knows which one is new
        4) If user marks all as read, badge becomes 0.
      - Must not introduce lag, global refetch, or heavy queries.

      HARD REQUIREMENTS
      - No global revalidatePath("/") or router.refresh() for the whole dashboard.
      - Avoid heavy queries. Use count queries with indexes.
      - Use optimistic UI updates: badge decrements instantly.
      - Navigation must be instant. Only fetch minimal data needed.
      - Must gracefully handle errors (no "Gagal memuat notifikasi" without retry path).
      - Only touch notification-related files + target pages (Leads/WA Click) for focus/highlight. Do not change other menus.

      DATA MODEL ASSUMPTION
      We already have Notification[] on User model. Use it.
      Notification must minimally contain:
      - id
      - userId
      - type (LEAD | WA_CLICK)
      - entityId (leadId or waClickId)
      - isRead boolean
      - createdAt
      - title/message (optional)
      If missing fields, add only what’s necessary via Prisma migration (minimal).

      TASKS

      1) Fix "Gagal memuat notifikasi"
      - Locate notification fetch endpoint used by bell dropdown.
      - Ensure it returns properly and handles auth.
      - Add server-side try/catch; return { ok:false, error } instead of throwing.
      - Ensure frontend handles ok=false by showing retry.

      2) Add super-light unread count endpoint (FAST)
      - Create GET /api/dashboard/notifications/unread-count
      - Returns: { ok:true, data:{ unreadCount:number } }
      - Query MUST be a single prisma.notification.count({ where:{ userId, isRead:false } })
      - Add DB index if missing:
        - Notification: @@index([userId, isRead, createdAt]) or at least @@index([userId, isRead])
      - Add short TTL cache (optional) 5–15s max OR rely on client staleTime. Keep correct.

      3) Bell badge UI
      - On dashboard layout mount, fetch unread-count once and set badge.
      - Polling strategy (must not be heavy):
        - Either: poll unread-count every 20–30 seconds
        - Or: refetch on window focus ONLY for this count
      - Do NOT refetch heavy dropdown list unless user opens dropdown.

      4) Dropdown list endpoint (paged, fast)
      - GET /api/dashboard/notifications?limit=20&cursor=...
      - Returns unread first; small payload.
      - Query must be indexed: where { userId } orderBy createdAt desc, select minimal fields.
      - No joins unless needed.

      5) Clicking a notification (core behavior)
      - On click:
        A) Optimistic UI:
          - Immediately mark notification as read in local state
          - Decrement unreadCount immediately (min 0)
        B) Server mutation:
          - POST /api/dashboard/notifications/mark-read { notificationId }
          - Updates isRead=true where userId matches
          - Returns ok
        C) Navigate:
          - If type=LEAD: router.push(`/dashboard/leads?focus=<entityId>&notif=<notificationId>`)
          - If type=WA_CLICK: router.push(`/dashboard/whatsapp-click?focus=<entityId>&notif=<notificationId>`)
      - DO NOT trigger any global cache invalidation.
      - If server call fails, revert optimistic state and show toast.

      6) "Mark all as read"
      - Add POST /api/dashboard/notifications/mark-all-read
      - Updates all unread notifications for userId to isRead=true
      - Optimistic set unreadCount=0 and clear unread list.

      7) Leads page and WA Click page: focus + highlight without heavy refetch
      - On those pages, implement:
        - Read query param focus=<id>
        - When the table data is already in memory (or after current page loads), find the row with that id:
          - scrollIntoView({ behavior:"smooth", block:"center" })
          - add highlight class (e.g. ring/ bg) for 2–3 seconds then fade
        - If the row is not on the current page due to pagination:
          - minimal approach: fetch that single entity by id with a tiny endpoint (GET /api/dashboard/leads/<id> or /wa-click/<id>) and then:
            - either show a "Focused item" pinned mini-row at top OR
            - jump pagination to the page containing it if your API supports it
        - MUST NOT refetch the whole list just for focus.
      - Ensure the highlight is purely client-side and cheap.

      8) Create notifications on new Lead / WA Click (if not already)
      - When new lead is created or new WA click recorded:
        - Create Notification row for the relevant user (sales user)
        - type and entityId set accordingly
      - This must be done in the existing creation flow only; minimal addition.

      9) Performance guardrails
      - Any notification query must be select-minimal.
      - No extra queries on every route change.
      - No blocking SSR.
      - Use React Query/SWR staleTime to avoid repeated calls.
      - Ensure PrismaClient singleton remains intact.

      DELIVERABLES
      - Bell shows unread badge number (red) reliably.
      - Dropdown loads fast, no "Gagal memuat notifikasi" except transient with retry.
      - Click notification => badge decrements instantly and navigates to correct menu and highlights correct row.
      - Mark all => unread becomes 0 instantly.
      - No slowdown to existing fast dashboard navigation; no global refresh/revalidate introduced.

### [X] P3.3.36 - fix ONLY dashboard notifications loading (currently shows "Gagal memuat notifikasi").

      You are Codex. STRICT MINIMAL PATCH: Fix ONLY dashboard notifications loading (currently shows "Gagal memuat notifikasi"). Do not change anything else. Do not refactor. Do not touch sales page. Do not affect dashboard performance.

      SCOPE LOCK
      Allowed edits ONLY in:
      - notification API route(s) or server function(s) that fetch notifications
      - notification UI component that calls it (bell dropdown)
      - (optional) Prisma schema only if Notification table/fields are missing (but do not change unrelated models)

      FORBIDDEN
      - No changes to other dashboard menus/pages
      - No global middleware changes unless strictly required to allow /api/dashboard/notifications
      - No router.refresh, no revalidatePath, no global invalidation
      - No new heavy queries, no joins, no extra requests per navigation

      GOAL
      - Bell dropdown must load notifications successfully (no "Gagal memuat notifikasi")
      - It must be FAST:
        - unread count: O(1) count query with index
        - list: single indexed query, limit <= 20, select minimal fields
      - If API fails, show retry button (already exists). But primary goal is API must not fail.

      STEP 1 — Find the actual failing request
      - Identify the exact API being called when opening notifications (network tab or code).
      - Confirm whether it fails due to:
        A) 401/403 (auth/session)
        B) 404 (route mismatch)
        C) 500 (server error/prisma error)
        D) JSON shape mismatch (frontend expects {ok,data} but API returns something else)

      STEP 2 — Make the notifications API robust and compatible
      Implement or fix:
      GET /api/dashboard/notifications
      Response MUST be:
        { ok: true, data: { unreadCount: number, items: Array<{ id, type, entityId, isRead, createdAt, title? }> } }
      On error, return:
        { ok: false, error: { code, message } }
      Status can be 200 to avoid frontend treating it as fatal.

      Important:
      - Must authenticate user and scope by userId.
      - Use Prisma with minimal select:
        prisma.notification.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { id:true, type:true, entityId:true, isRead:true, createdAt:true, title:true }
        })
      - unreadCount = prisma.notification.count({ where: { userId, isRead:false } })
      - Run both in Promise.all (parallel).

      STEP 3 — Fix auth/session retrieval ONLY for this endpoint
      - Use the existing auth helper used elsewhere in dashboard APIs (do not invent a new auth system).
      - Ensure userId is obtained reliably.
      - If user is not authenticated:
        return { ok:false, error:{code:'UNAUTHORIZED', message:'Unauthorized'} } (no throw).

      STEP 4 — Fix frontend parsing ONLY for notifications
      - In bell dropdown component, update fetch parsing to match API shape:
        - if (!json.ok) show "Gagal memuat notifikasi"
        - else show json.data.items and unreadCount
      - Ensure no infinite retry loop.
      - Ensure request happens ONLY when dropdown opens (lazy), not on every render.

      STEP 5 — Add one tiny debug log guarded by env (no performance impact)
      - If NEXT_PUBLIC_DEBUG_NOTIF === '1' (client) log the response ok/error once.
      - If DEBUG_NOTIF === '1' (server) log { userId, itemsCount, unreadCount } and error stack.
      No logs otherwise.

      STEP 6 — Add index ONLY if missing and ONLY on Notification
      - Add Prisma index to make it fast:
        model Notification {
          @@index([userId, isRead, createdAt])
        }
      - Create migration only if schema currently lacks this.
      - No other schema changes.

      DELIVERABLE
      - Notifications dropdown loads without error.
      - Still fast, no extra requests on navigation.
      - Only notification-related files changed.
      - Provide a short list of changed files at the end (as a code comment).

### [x] P3.3.37 - You are Codex. EMERGENCY FIX: Undo the wrong change that added a new "Klik terbaru" section and made dashboard slow. Then implement the correct behavior using ONLY existing Leads and WhatsApp Clicks data. Do NOT add any new dashboard section/page widgets. Do NOT touch public Sales Page.

      ABSOLUTE REQUIREMENTS
      - Remove the newly added "Klik terbaru" section completely (UI + component + route + API + DB queries) so dashboard returns to previous fast state.
      - DO NOT create any new section/card/table anywhere.
      - The ONLY UI change allowed is the Bell notification dropdown/badge.
      - Must NOT make dashboard slow again: no heavy queries, no frequent polling, no global refresh, no revalidatePath("/").

      DESIRED BEHAVIOR (THE ONLY FEATURE TO IMPLEMENT)
      When there are NEW Leads or NEW WhatsApp Clicks:
      1) Bell icon shows red badge with total new items count (lead new + wa click new).
      2) Clicking bell shows a list of those new items grouped by type (Lead / WhatsApp Click).
      3) Clicking one item:
        - instantly decreases the badge by 1 (optimistic)
        - navigates to the correct existing section/menu:
          - lead -> /dashboard/leads
          - wa click -> /dashboard/whatsapp-click (existing page/section)
        - focuses/highlights the exact row so user knows "this is the new one"
      4) When the row is clicked/opened, that item is considered "read" and removed from "new" list.

      IMPORTANT: "New" definition MUST use existing data, no new tracking table unless absolutely necessary.
      Preferred: use createdAt > lastSeenAt per user, OR add a single lightweight per-user cursor timestamp.
      If there is already a Notification table, you may use it ONLY if it is already in schema; otherwise DO NOT introduce a new notification system that requires heavy data creation. Minimal additions only.

      PERFORMANCE RULES
      - Badge count endpoint must be O(1) indexed queries and extremely fast:
        - count leads where salesId=... and createdAt > lastSeenLeadAt (or unread flag)
        - count waClicks where salesId=... and createdAt > lastSeenWAClickAt (or unread flag)
      - List endpoint must fetch only TOP 20 newest combined items with minimal select fields.
      - NO joins. NO includes. NO full scans. Add indexes if missing.
      - Fetch ONLY when bell dropdown opens. Do not fetch on every route change.
      - Optional polling: 20–30s max, or only on focus. Keep light.

      TASKS (DO IN ORDER)

      1) ROLLBACK THE WRONG ADDITION (MANDATORY FIRST)
      - Find and delete the "Klik terbaru" section from dashboard UI.
      - Remove any new routes/components/API endpoints added for it.
      - Remove any new heavy queries causing slowness.
      - Confirm dashboard returns to previous performance baseline.

      2) IMPLEMENT "NEW ITEM" TRACKING (MINIMAL)
      Choose the lightest safe approach:
      Option A (recommended, minimal DB change):
      - Add fields to User table:
        - lastSeenLeadAt DateTime?
        - lastSeenWAClickAt DateTime?
      These act as cursors. "New" = createdAt > lastSeenXAt.
      When user clicks an item (lead/wa click), update the relevant cursor to at least that item's createdAt (or now).
      This avoids creating many Notification rows and is extremely fast.

      Option B (only if already exists):
      - Use existing Notification table with isRead and entityId, but do NOT create new UI sections.

      3) API endpoints (dashboard only)
      - GET /api/dashboard/notifications/unread-count
        returns { ok:true, data:{ count:number } }
        count = leadsNewCount + waNewCount
      - GET /api/dashboard/notifications/list?limit=20
        returns { ok:true, data:{ items:[ { type:'LEAD'|'WA_CLICK', id, createdAt, label, focusId } ] } }
        - label should be lightweight (e.g. lead name or car title)
      - POST /api/dashboard/notifications/mark-read
        body: { type, focusId, createdAt }
        updates lastSeenLeadAt or lastSeenWAClickAt accordingly OR marks notification read.

      Ensure auth + salesId scoping.
      Add required indexes if missing:
      - Lead: index (salesId, createdAt)
      - WhatsappClick: index (salesId, createdAt)

      4) Bell UI (ONLY UI change allowed)
      - Add red badge with unread count.
      - On open dropdown: fetch list + count.
      - On click item:
        - optimistic decrement badge
        - call mark-read
        - navigate to target page with query param:
          /dashboard/leads?focus=<leadId>&new=1
          /dashboard/whatsapp-click?focus=<waClickId>&new=1
      No global refresh.

      5) Target pages highlight (minimal & safe)
      - On leads page and whatsapp-click page:
        - read focus param
        - after table renders (or data exists), scroll to row and apply highlight for 2–3s
        - NO heavy refetch
        - If row not in current page due to pagination: fetch that single entity by id (tiny endpoint) and show a small pinned "Focused item" row at top; do not reload full list.

      6) Verify
      - No "Klik terbaru" section exists anymore.
      - Dashboard speed is restored.
      - Bell shows correct new count.
      - Clicking reduces count and navigates + highlights row.
      - No performance regression.

      OUTPUT
      - Provide list of files removed/changed.
      - Confirm no other dashboard sections were modified.
      - Confirm Sales Page untouched.

### [X] P3.3.38 - STRICT FIX: Add missing WA_CLICK notifications. Do not change anything else.

      FACTS:
      - Notification table exists and works for LEAD_NEW.
      - whatsapp_click table exists, id is TEXT.
      - Currently NO Notification rows are created for WA clicks.
      - Bell notification logic already reads from Notification table.

      GOAL:
      Whenever a new whatsapp_click is created, create ONE corresponding Notification row.
      No UI changes. No new sections. No performance regression.

      SCOPE LOCK:
      - Allowed to modify ONLY the code path that handles whatsapp_click creation.
      - Allowed to insert into Notification table.
      - Do NOT touch dashboard UI, sales page, or other features.

      IMPLEMENTATION:
      1) Locate where whatsapp_click rows are created (API / server action / backend handler).
      2) After successful whatsapp_click insert:
        - Find the related sales userId.
        - Insert into Notification:
          {
            userId,
            type: 'WA_CLICK_NEW',
            waClickId: whatsapp_click.id (TEXT),
            createdAt: now(),
            readAt: null
          }
      3) Ensure this insert is:
        - Fire-and-forget OR inside same transaction (preferred).
        - Very lightweight (single insert).
      4) Do NOT add any joins or extra queries in notification listing.
      5) Do NOT add any new UI or dashboard section.

      VERIFY:
      - Trigger a new WA click.
      - One new Notification row with type=WA_CLICK_NEW appears.
      - Bell unread count increases.
      - Clicking notification navigates to existing whatsapp-clicks page and highlights row.

      DELIVERABLE:
      - Only whatsapp_click creation code touched.
      - Only Notification insert added.
      - Performance unchanged.

### [x] P3.3.39 - Fix build error in app/api/notifications/route.ts ONLY. Do not touch anything else.

      Problem:
      TypeScript error: type "WA_CLICK" not assignable to NotificationType.
      Also note whatsapp_click.id is TEXT, so waClickId must be string, not number.

      Tasks:
      1) Replace all occurrences of notification type "WA_CLICK" with the correct enum value "WA_CLICK_NEW" (matching LEAD_NEW naming).
      2) Ensure schema.prisma enum NotificationType includes WA_CLICK_NEW.
      3) Ensure Postgres enum NotificationType includes 'WA_CLICK_NEW' (document SQL for Supabase).
      4) Fix mark-read validation for waClickId:
        - treat waClickId as string (typeof === "string")
        - updateMany where { type:"WA_CLICK_NEW", waClickId: <string>, readAt:null }
      No refactors, no other changes.

      Deliverable:
      - Build passes.
      - Notifications API works.

### [X] P3.3.40 - Fix build errors related to NotificationType enum for WhatsApp click notifications. Change ONLY notification-related code. No refactors. No other features.

      Facts:
      - Prisma Client currently recognizes NotificationType value "WA_CLICK" (TypeScript suggests it).
      - Code uses "WA_CLICK_NEW" which fails compilation.
      - whatsapp_click.id is TEXT => waClickId must be string.

      Tasks:
      1) Replace ALL occurrences of "WA_CLICK_NEW" with "WA_CLICK" in notification-only files:
        - lib/notifications.ts
        - app/api/notifications/route.ts
        - any notifier creation/mark-read for WA clicks
      2) Ensure schema.prisma enum NotificationType includes WA_CLICK (and LEAD_NEW).
      3) Ensure Supabase Postgres enum NotificationType includes value 'WA_CLICK' (provide SQL command in comment).
      4) Ensure waClickId is treated as string everywhere (no typeof === "number").
      5) Build must pass.

      Deliverable:
      - next build passes
      - notifications endpoints work
      - only notification-related code changed

### [x] P3.3.41 - FIX BUGS
    You are Codex. STRICT MICRO-PATCH ONLY. DO NOT change ANYTHING except: (1) fix notifications-related 500 errors, (2) add a red bell indicator (badge/dot) that appears when there are unread notifications and disappears after they are read. NO other files, NO refactors, NO new sections/pages/widgets, NO performance regressions, NO changes to public sales page.

    ALLOWED SCOPE ONLY
    1) prisma/schema.prisma (Notification.waClickId type alignment only)
    2) app/api/notifications/** (GET list, GET unread-count, PATCH mark-read)
    3) the bell notification component (the existing header/bell dropdown component ONLY)
    4) lib/notifications.ts ONLY if it is directly used by (2) or (3)
    5) existing WA click creation handler ONLY to add 1 Notification insert after WA click insert
    6) app/api/leads/whatsapp-stats ONLY if it crashes due to 'all' parsing (minimal)

    FORBIDDEN
    - Any UI changes outside the bell component
    - Any new dashboard sections/widgets/cards/tables (NO “Klik terbaru”, NO new lists)
    - Any changes to caching system, routing, other APIs
    - Any global revalidation: no revalidatePath("/"), no router.refresh()
    - Any heavy queries or joins

    PERFORMANCE REQUIREMENTS (MUST)
    - Bell red indicator must be based on a single fast endpoint:
      GET /api/notifications/unread-count
      implemented as exactly ONE prisma.notification.count({ where:{ userId, readAt:null } })
    - Fetch unread-count:
      - once on dashboard layout/bell mount
      - and once when dropdown opens
      - and after marking read (optimistic update + optional single refetch)
    - No frequent polling. If polling exists already, do not increase frequency.

    FACTS
    - Supabase Postgres
    - "whatsapp_click".id is TEXT
    - NotificationType supports: "LEAD_NEW" and "WA_CLICK" (use EXACTLY)
    - Notification.waClickId must be TEXT => Prisma String?

    GOALS
    A) Stop all notifications 500 errors:
      - GET /api/notifications?limit=20
      - GET /api/notifications/unread-count
      - PATCH /api/notifications (mark read)
    B) Bell shows RED indicator when unreadCount > 0.
    C) After user clicks a notification item (mark-read), red indicator disappears when unreadCount becomes 0.
    D) Must remain fast (no slowdown).

    TASKS

    1) Prisma schema alignment (minimal)
    - In prisma/schema.prisma change ONLY:
      Notification.waClickId Int?  -->  String?
    - Nothing else.

    2) API robustness (never 500)
    - Wrap all /api/notifications handlers in try/catch.
    - On error return HTTP 200:
      { ok:false, error:{ code:'INTERNAL', message:'<short>' } }
    - Add server debug logs only when DEBUG_NOTIF=1.

    3) Unread count endpoint (fast)
    - GET /api/notifications/unread-count:
      - Authenticate using existing dashboard auth helper.
      - If no userId: return { ok:false, error:{ code:'UNAUTHORIZED', message:'Unauthorized' } } (status 200).
      - unreadCount = prisma.notification.count({ where:{ userId, readAt:null } })
      - return { ok:true, data:{ unreadCount } }

    4) List endpoint (fast)
    - GET /api/notifications?limit=20:
      - limit cap at 20
      - in Promise.all: findMany (take limit) + count
      - select minimal fields: id,type,leadId,waClickId,createdAt,readAt
      - return { ok:true, data:{ unreadCount, items } }

    5) Mark read endpoint (PATCH)
    - PATCH /api/notifications:
      - Support marking by notificationId OR type+leadId OR type+waClickId(string)
      - updateMany with where { userId, readAt:null, ... }
      - set readAt = now
      - return { ok:true, updated:<count> } (status 200 always)
      - waClickId must be treated as string (no number parsing)

    6) Ensure WA click creates Notification (1 insert only)
    - In existing WA click creation handler:
      - after inserting whatsapp_click, insert Notification:
        { userId:<sales userId>, type:'WA_CLICK', waClickId:<string id>, readAt:null }
      - exactly one additional insert, no heavy queries.

    7) Bell red indicator UI (ONLY in bell component)
    - Add a small red dot OR number badge on the bell icon when unreadCount > 0.
    - Behavior:
      - On component mount: fetch unread-count once.
      - When dropdown opens: fetch list (which also returns unreadCount) and update badge state.
      - When user clicks a notification item:
        - Optimistically decrement unreadCount (min 0) so red indicator updates instantly.
        - Call PATCH mark-read.
        - If PATCH fails: revert unreadCount and show a small error message/toast.
      - When unreadCount becomes 0: red indicator must disappear.

    - DO NOT change dropdown layout beyond adding badge on bell icon.
    - DO NOT add new sections/pages. Use existing dropdown list.

    FINAL ACCEPTANCE
    - Unread bell indicator appears when there are unread Lead or WA click notifications.
    - After clicking/reading notifications until none left, the red indicator disappears.
    - No other UI changes.
    - No endpoint returns 500.
    - Performance remains fast (one count query + take 20 list).

    OUTPUT
    - List the exact files changed (must be within allowed scope).
    - Confirm no other files were modified.

### [X] P3.3.41 - Fix ONLY the errors that happen WHEN clicking a notification (lead/wa click). Keep everything fast. Do NOT change sales page. Do NOT add any new UI sections. Minimal diffs.

    Observed:
    Clicking notifications triggers a cascade of 500 errors:
    - /api/leads/whatsapp-stats?waEntrypoint=all&waCarId=all
    - /api/cars
    - /api/sales/2
    - /api/dashboard/stats
    This indicates notification click is causing a global refresh/refetch or navigation that re-triggers multiple dashboard requests.

    GOALS
    A) Clicking a notification must NOT trigger global refetch/refresh.
    B) Clicking a WA-click notification must NOT call whatsapp-stats with invalid params that crash (handle 'all').
    C) Marking notification read must be lightweight and never 500.

    SCOPE LIMIT
    Allowed changes ONLY in:
    - Bell notification click handler component
    - /api/notifications endpoints (mark-read only)
    - /api/leads/whatsapp-stats endpoint parsing (only to handle 'all' without crashing)
    FORBIDDEN:
    - Changing other dashboard APIs (/api/cars, /api/dashboard/stats, /api/sales/2)
    - Any new widgets/sections/pages
    - router.refresh(), revalidatePath(), global invalidations

    TASKS

    1) Remove global refresh/refetch on notification click
    - Find the bell dropdown item click handler.
    - Ensure it does ONLY:
      a) optimistic UI decrement unread count
      b) fire PATCH /api/notifications to mark read (do NOT await before navigating)
      c) navigate via router.push() to existing pages:
        - Lead -> /dashboard/leads?focus=<leadId>&hl=1
        - WA click -> /dashboard/whatsapp-clicks?focus=<waClickId>&hl=1
    - Explicitly remove any calls like:
      router.refresh(), revalidatePath(), mutate('*'), queryClient.invalidateQueries(global), or any “refresh dashboard stats” after click.
    - Ensure click does NOT cause full page reload (no window.location, no form submit). Use button with type="button".

    2) Fix whatsapp-stats endpoint to accept 'all' safely (must stop 500)
    - In /api/leads/whatsapp-stats:
      - If waEntrypoint === 'all' => do not filter by entrypoint
      - If waCarId === 'all' => do not filter by carId
      - Do not parse 'all' as number.
      - Wrap handler in try/catch and return { ok:false, error } status 200 instead of throwing.
    - Keep query minimal. No new joins.

    3) Make /api/notifications PATCH never 500
    - Wrap in try/catch, return { ok:false, error } status 200.
    - Accept waClickId as string (TEXT). No number validation.

    4) Highlight behavior must NOT fetch global dashboard data
    - If highlight feature currently triggers extra requests, limit it to client-side scroll/highlight only after existing list loads.
    - Do NOT add any new fetches besides what's already on the target page.

    ACCEPTANCE
    - Clicking notification does NOT trigger requests to /api/cars, /api/dashboard/stats, /api/sales/2.
    - whatsapp-stats no longer 500 even with waEntrypoint=all&waCarId=all.
    - Notification click remains instant and dashboard stays fast.
    - Only the specified files changed.

### [x] P3.3.42 - STRICT ROLLBACK: Remove Bell Notifications (lonceng) feature entirely and everything related to it. Do not touch any other dashboard features. Keep Leads and WhatsApp Click pages/menus exactly as they were before notifications were introduced. Keep performance fast.

      ALLOWED CHANGES ONLY:
      - Remove bell icon UI and dropdown from dashboard header/navbar
      - Remove /api/notifications endpoints (all files under app/api/notifications/**)
      - Remove any notification helpers (lib/notifications.ts etc) and their imports/usages
      - Remove any code added to create Notification rows when a Lead/WhatsAppClick is created
      - Remove any click-to-highlight logic that depends on bell notifications (only if it was introduced for bell; revert to previous behavior)
      - Remove any notification-related query params handling (focus/hlEntry/hlCarId) if it was introduced solely for bell

      FORBIDDEN:
      - Do NOT change Leads page logic/data fetching/UI
      - Do NOT change WhatsApp Click page logic/data fetching/UI (except removing bell-introduced highlight hooks)
      - Do NOT change cars/mobil pages or dashboard stats
      - Do NOT touch public Sales Page
      - Do NOT add any new section/widgets/pages
      - Do NOT modify caching/performance code outside notifications

      ACCEPTANCE:
      - No bell icon, no dropdown, no notif requests.
      - No network calls to /api/notifications or unread-count.
      - Leads & WhatsApp Click menus remain and work normally.
      - Dashboard remains fast or faster.
      - Build passes.
      - Provide list of changed/deleted files only related to notifications.

### [x] P3.3.43 - Tight UI cleanup for /dashboard/sales table ONLY. Do not change business logic, API, or performance.

    Tasks:
    1) Replace "Buka profil" and "Kelola paket" text links with compact buttons:
      - style: inline-flex, items-center, px-3 py-1.5, rounded-lg, text-sm
      - variants: outline/ghost (not solid red)
    2) Fix "Aksi" column layout:
      - Use a vertical stack container with consistent gap (gap-2)
      - Ensure buttons have same width (w-full max-w-[180px]) so they align nicely
    3) Fix invite link display:
      - Use a readonly input with w-full min-w-0 and truncate/ellipsis
      - Add Copy button next to it (flex row) without text clipping
      - Prevent overflow in table cell (min-w-0, break-words for long strings)
    4) Ensure mobile responsiveness:
      - On small screens, stack actions and keep table from overflowing horizontally
    5) No new components/pages. Only styling/layout in this page/component.
    Deliverable: visually clean, aligned, no text clipping.

### [X] P3.3.44 - Create a new Admin-only page to manage Sales enable/disable, without touching existing /dashboard/sales behavior besides adding a link/button to the new page. Must remain fast. Do not touch public sales page UI.

    New page:
    - Route: /dashboard/sales/status (admin only)
    - Shows list of sales with status + actions Enable/Disable
    - Keep UI clean and responsive.

    Data model (minimal):
    - Add Sales.isActive Boolean @default(true)
    - Add User.isActive Boolean @default(true) (or reuse existing if already exists)
    - Add Car.isActive Boolean @default(true) if not exists
    - Add Car.disabledReason String? (only if needed to restore correctly)

    Disable action (transactional, fast):
    - When admin disables a sales:
      1) set Sales.isActive=false
      2) set User.isActive=false for the linked user
      3) updateMany Car where salesId = X and isActive=true:
        set isActive=false and disabledReason='SALES_DISABLED'
    - Use a single transaction and updateMany (no per-row updates).
    - No global revalidatePath/refresh.

    Enable action:
    - set Sales.isActive=true
    - set User.isActive=true
    - updateMany Car where salesId = X and disabledReason='SALES_DISABLED':
      set isActive=true and disabledReason=null

    Access control:
    - Only admin role can access /dashboard/sales/status and its APIs.

    API:
    - Create minimal endpoints under /api/admin/sales-status:
      - GET list (paged)
      - POST disable {salesId}
      - POST enable {salesId}
    - Queries must be indexed and select minimal fields.

    Integration:
    - On /dashboard/sales, add a single small button "Kelola Status" that links to /dashboard/sales/status.
    - Do not change any other UI/logic on /dashboard/sales.

    Performance:
    - Use server-side list with pagination (take 20/50).
    - Add needed DB indexes: Sales.isActive, Car.salesId+isActive, Car.salesId+disabledReason.
    - Must not slow down other pages.

    Deliverables:
    - New page exists and works.
    - Disable/Enable affects related data as specified.
    - No changes to public pages.
    - No regressions and stays fast.

### [x] P3.3.45 - FIX BUGS
You are Codex. STRICT HOTFIX: Fix ONLY GET /api/sales returning 500. MUST remain SUPER NGEBUT. MUST NOT change any existing fast flow, caching behavior, or other endpoints/pages. Minimal diff.

NON-NEGOTIABLE RULES
- Do NOT touch public sales page.
- Do NOT touch components/dashboard/data-cache.ts or any caching/flow logic that is already fast.
- Do NOT refactor, rename, or reorganize files.
- Only edit the /api/sales route handler and the minimal query inside it.
- No new features. No new UI. No new endpoints.

GOAL
- /api/sales must NEVER respond with 500.
- /api/sales must be EXTREMELY FAST (single small query, minimal select).
- Must not cause any additional refetch or revalidate elsewhere.

IMPLEMENTATION REQUIREMENTS

1) Keep response backward-compatible
- Preserve the existing JSON shape the frontend expects (do NOT change key names/structure).
- If the current code returns {sales: ...} keep it.
- Only adjust error-handling and query internals.

2) Make it fast
- Exactly ONE Prisma query in the success path.
- Use findUnique/findFirst with a strict WHERE and SELECT only fields actually used by dashboard header/menu.
- Absolutely NO include, NO nested relations, NO aggregates, NO full table scans.

3) Make it robust (no 500)
- Wrap the handler in try/catch.
- If auth missing or user has no salesId:
  - Return a safe non-500 response that the existing UI can handle without breaking.
  - Do NOT throw.
- If Prisma throws, return the same safe non-500 response (log behind env only).

4) Auth must not add overhead
- Use the existing auth method already used by other dashboard APIs (do not introduce a new auth library).
- Extract only userId + role + salesId.

5) Debug logs must be OFF by default
- Only log when process.env.DEBUG_API_SALES === '1'
- Log minimal: { userId, salesId, message } (no sensitive data)

ACCEPTANCE TESTS
- Opening dashboard no longer throws HttpError for /api/sales.
- /api/sales latency is minimal (single query).
- No changes to any other fast flows.
- Only /api/sales file changed.

DELIVERABLE
- Provide a short note listing the single file changed and confirming no other files were touched.

### [] P3.3.46 - FIX BUGS
You are Codex. STRICT HOTFIX: Fix ONLY GET /api/sales/:id (dynamic route) returning 500. MUST remain SUPER NGEBUT. MUST NOT change any existing fast flow/caching logic, and must not touch any other endpoints/pages. Minimal diff.

NON-NEGOTIABLE RULES
- Do NOT touch components/dashboard/data-cache.ts.
- Do NOT touch public sales page.
- Do NOT refactor project structure.
- Only edit the route handler for /api/sales/[id] (or equivalent) and its internal Prisma query.
- Preserve response JSON shape exactly as before (keys/structure).

GOAL
- /api/sales/1 must NEVER respond with 500.
- Must be EXTREMELY FAST: exactly ONE Prisma query, minimal select, no includes, no joins, no aggregates.
- No extra requests, no revalidation.

TASKS
1) Locate the route handler that serves GET /api/sales/[id]
   (e.g. app/api/sales/[id]/route.ts or pages/api/sales/[id].ts).

2) Wrap handler in try/catch:
   - On any error, DO NOT throw unhandled exceptions.
   - Return a safe response that keeps the same JSON shape expected by frontend.
   - If you must keep status codes, at least ensure it does not produce 500 for normal missing/unauthorized cases:
     - Unauthorized -> return 200 with { ok:false, ... } OR 200 with { sales:null } (whichever matches existing shape)
     - Not found -> same (no 500)
   - Add debug logs only if process.env.DEBUG_API_SALES === '1'.

3) Validate and parse :id safely:
   - If id is not a valid integer, return safe empty/not found response (no 500).

4) AuthZ (must be cheap):
   - Use existing auth helper.
   - SALES role can only access their own salesId; if requesting different id, return safe unauthorized response (no 500).
   - ADMIN can access any id.

5) One fast Prisma query only:
   - prisma.sales.findUnique({ where:{ id }, select:{ ONLY fields needed by UI } })
   - NO include relations. NO counts.
   - Ensure index usage (id is PK so fast).

ACCEPTANCE
- GET /api/sales/1 returns 200 always (or at least not 500) with the same JSON shape.
- Dashboard no longer throws HttpError for /api/sales/1.
- Latency remains minimal (single query).
- Only the /api/sales/[id] handler file changed.

DELIVERABLE
- List the single file changed.
- Confirm no other files touched.

### [x] P3.3.47 - FIX BUGS
You are Codex. STRICT HOTFIX: Fix ONLY GET /api/admin/sales-enabled returning 500.
Must remain SUPER FAST. Must NOT change any other fast flows, and must NOT touch public sales page.
Minimal diff.

NON-NEGOTIABLE RULES
- Only touch:
  - app/api/admin/sales-enabled/route.ts (or the actual handler file for this endpoint)
  - (optional) a single caller file IF and ONLY IF it currently expects a different response shape
- Do NOT refactor any other APIs.
- Do NOT change /dashboard/sales list page behavior (except it should stop erroring because API works).
- No router.refresh, no revalidatePath, no global invalidations.
- No heavy queries, no includes, no joins, no full scans.

GOAL
- /api/admin/sales-enabled must NEVER return 500.
- Must be EXTREMELY FAST:
  - one prisma query total (or two max if you must compute counts, but avoid counts).
  - select minimal fields only.
- Must be ADMIN-only:
  - if not admin -> return a safe response (no 500).

REQUIRED IMPLEMENTATION
1) Locate actual route handler serving /api/admin/sales-enabled.
2) Wrap in try/catch:
   - On error: return status 200 with JSON:
     { ok:false, error:{ code:'INTERNAL', message:'<short>' } }
   - NEVER throw.
   - Add debug logs only behind env:
     if (process.env.DEBUG_ADMIN_SALES === '1') console.error('[admin-sales-enabled]', { message, stack })

3) AuthZ (cheap):
   - Use the same auth/session helper used in other dashboard/admin APIs.
   - If no session/user: return { ok:false, error:{ code:'UNAUTHORIZED', message:'Unauthorized' } } status 200.
   - If role !== 'admin': return { ok:false, error:{ code:'FORBIDDEN', message:'Forbidden' } } status 200.

4) Query (super fast):
   - Purpose of this endpoint: return sales list with enabled/disabled state.
   - Use ONE query:
     prisma.sales.findMany({
       orderBy:{ id:'desc' },
       take: 50 (or match current UI pagination),
       select:{
         id:true,
         name:true,
         slug:true,
         phone:true,
         isActive:true,        // if field exists
         createdAt:true
       }
     })
   - Absolutely NO include relations.
   - If isActive field does not exist yet:
     - Return ok:false with a clear message telling the UI "Missing Sales.isActive" (do not 500),
     - OR (if product requires it) add Sales.isActive Boolean @default(true) with migration.
     - Keep migration minimal and DO NOT touch other tables.

5) Response shape (keep caller happy):
   - If caller expects { ok:true, data:{ items:[...] } } then return that.
   - If caller expects { items:[...] } keep that.
   - IMPORTANT: preserve the existing contract used by the UI. Do not invent a new one—inspect the caller and match it.

ACCEPTANCE TESTS
- Calling GET /api/admin/sales-enabled returns HTTP 200 always (ok true/false), never 500.
- If admin: returns list quickly.
- If not admin: returns ok:false forbidden quickly.
- UI no longer shows "Gagal memuat sales(500)".
- Only the endpoint file (and possibly 1 caller file for parsing) is changed.

DELIVERABLE
- List exact files changed.
- Confirm no other files were touched.

### [x] P3.3.48 - IMPROVEMENT
  Apply a strict filter so inactive sales are not shown on /dashboard/sales.

  Constraints:
  - Do NOT change any UI layout or other flows.
  - Do NOT touch public sales page.
  - Keep performance fast: only add a WHERE filter.
  - Only change the data source for /dashboard/sales list (API route / server query used by that page).

  Task:
  1) Find the API/handler used by https://mobilhub.id/dashboard/sales to fetch sales list.
  2) Add filter: where { isEnabled: true } (or isActive:true if that is the existing field; but in this project we added Sales.isEnabled).
  3) Ensure default sorting/pagination stays the same.
  4) Ensure response shape is unchanged.
  5) No other code changes.

  Acceptance:
  - Disabled sales do not appear at all in /dashboard/sales.
  - Enabled sales still appear normally.
  - No performance regression.

### [x] P3.3.48 - IMPROVEMENT MAIN PAGE
    Hide inventory from disabled sales on the main public homepage (/) and any public car listing queries used there.

    Constraints:
    - Do NOT change any UI/markup/layout on the public homepage.
    - Only change the data query/filter.
    - Keep it SUPER FAST: add a simple WHERE filter, no heavy joins, no extra requests.
    - Do NOT touch dashboard pages.
    - Do NOT change caching behavior (keep current caching fast).

    Task:
    1) Locate the server query / API that provides car listings for the public homepage (/).
    2) Add a filter so cars from disabled sales are excluded:
      - where: { sales: { isEnabled: true } }
      - AND keep existing filters (published/active/etc).
    3) Ensure response shape and sorting remain unchanged.
    4) Add/ensure indexes for performance if needed:
      - Sales: index on isEnabled
      - Car: index on salesId (already likely)
    5) Do not introduce new includes; use a minimal relational filter.

    Acceptance:
    - If a sales is disabled (Sales.isEnabled=false), none of their cars appear on /.
    - Enabled sales cars still appear.
    - No UI changes and no performance regression.

### [x] P3.3.49 - IMPROVEMENT MAIN PAGE
STRICT CHANGE: Update ONLY the Sales cards section on the main homepage (the section that shows multiple Sales cards with sample cars + promo + testimonial). Do not change any other page/section. Must remain fast.

GOALS (only inside each Sales card):
1) Remove the current "Promo: ..." line at Sales level.
   Replace with per-car promo display, matching the Sales Page sidebar card style:
   - show car thumbnail image
   - car name (brand + model + year)
   - promo badge (if promo active for that car)
   - price: show original price struck-through + promo price (if promo), else normal price
   - keep it compact like sidebar card (no heavy layout)

2) Change the car item card background from purple to a soft blue theme
   - use subtle blue background + border, not loud
   - keep consistent with existing design system classes

3) Under the car items list, add ONE CTA button:
   - Primary button label: "Lihat mobil"
   - It should link to the sales public profile (subdomain): https://{sales.slug}.mobilhub.id
   - Use <a> for external subdomain, not Next <Link>.
   - Button style: clean, full width, nice (rounded, good padding)

4) Remove testimonials completely from these homepage Sales cards
   - Replace that space with the CTA button (or keep button at bottom after cars list)
   - No testimonial fetching anywhere.

PERFORMANCE / SCOPE RULES
- Change ONLY this homepage section + its data query.
- Must remain super fast:
  - Do NOT fetch all cars; only fetch TOP 2 cars per sales (or whatever currently shown).
  - Select minimal fields only (id, title/brand/model/year, mainImage, price, promo fields needed).
  - Do NOT fetch testimonials at all.
  - Do NOT add new API routes.
  - Do NOT add extra client-side fetching; keep it server-side like current.
- Do NOT touch Sales Page, dashboard pages, or other homepage sections.

DATA RULES (promo per car)
- Use existing car promo logic:
  - promo active if promoEnabled && (startAt <= now or null) && (endAt >= now or null)
  - ensure timezone correctness uses server time consistently (no client Date.now mismatch in SSR)
- Promo display:
  - If active promo: show badge "Promo" (or existing promo label) + show original price struck + promo price
  - If not promo: show only normal price, no badge

UI DETAILS
- Car list items inside each Sales card:
  - show image (small square thumbnail)
  - text: car name bold, meta small, price prominent
  - promo badge small pill
  - background soft blue, no purple
- Add "Lihat mobil" button at bottom of Sales card, full width

DELIVERABLE
- Only files related to homepage Sales cards changed.
- Testimonials removed from this section only.
- Promo is per-car and matches sidebar card style (image, badge, strike-through).
- Still fast (less data than before).
- Provide list of changed files.

### [x] P3.3.50 - IMPROVEMENT MAIN PAGE
STRICT EXTENSION: Add ONE additional "Kontak" button to the homepage Sales cards section that was just updated.
Do NOT change anything else. Keep everything fast.

SCOPE (ONLY):
- Homepage Sales cards section component
- Reuse existing Sales Page contact form component

GOALS
- Each Sales card has TWO buttons at the bottom:
  1) Primary: "Kunjungi"
     - Link to https://{sales.slug}.mobilhub.id
     - Use <a>, external subdomain
  2) Secondary: "Kontak"
     - Opens the SAME contact form used on the Sales Page
     - Submits lead to that sales (same logic, same API)

STRICT RULES
- DO NOT create a new contact form.
- DO NOT create a new API endpoint.
- DO NOT duplicate validation or submit logic.
- DO NOT add extra data fetching.
- DO NOT touch dashboard pages or public sales page.
- DO NOT degrade performance.

IMPLEMENTATION DETAILS
1) Reuse existing Sales Page contact form component:
   - Import and render it in a lightweight modal/dialog/sheet.
   - Pass the minimal required props (salesId / slug / name).
   - Lazy-mount the form ONLY when user clicks "Kontak".
     (Do NOT render it by default.)

2) Modal behavior:
   - Open on "Kontak" click
   - Close button + ESC support
   - No background scroll lock heavy logic

3) Lead behavior:
   - Submit creates a Lead for that sales (same as Sales Page).
   - On success:
     - Show success message (reuse existing success state).
     - Close modal.
   - Do NOT redirect user.

4) Performance guarantees:
   - No additional network request on initial page load.
   - Contact form JS should be code-split / dynamic import if possible.
   - No global revalidation or refresh.

5) Styling:
   - Buttons aligned horizontally:
     - "Kunjungi" = primary (filled)
     - "Kontak" = secondary (outline)
   - Full width on mobile, side-by-side on desktop.
   - Consistent with existing design tokens.

ACCEPTANCE
- Homepage loads just as fast as before.
- Clicking "Kontak" opens the exact same form as Sales Page.
- Submitting form creates a lead for the correct sales.
- No new APIs, no duplicate logic.
- Only homepage Sales cards code changed.

DELIVERABLE
- List of changed files (must be only homepage Sales cards + modal import).

### [x] P3.3.51 - IMPROVEMENT MAIN PAGE
STRICT UI PATCH: Apply ONLY to the homepage Sales cards section shown in screenshot. Do not change any data fetching logic, APIs, or other pages. Keep performance identical.

Tasks:

1) Make card contents aligned even with different content lengths
- Ensure each Sales card has a consistent layout structure:
  header (avatar/name/city) + description (clamped) + car list (fixed space) + buttons (bottom).
- Use flex-col with h-full and keep buttons pinned to bottom using mt-auto.
- Clamp description to a fixed number of lines (e.g. line-clamp-2 or 3) so cards have consistent height.
- Ensure car list area has consistent spacing and max height, preventing one card from pushing buttons down differently.

2) Make the blue car item cards clickable
- Each blue car card must be clickable and navigate to that car’s SALES detail page (not global car page).
- Use the sales subdomain (existing rule: no /slug path):
  URL format: https://{sales.slug}.mobilhub.id/car/{car.id}
  (If your sales car detail route differs, use the existing sales-page car detail route.)
- Use <a> with target="_blank" rel="noreferrer" (external subdomain).
- Add hover affordance (cursor-pointer + subtle hover background/border) without heavy JS.

3) Make "Kontak" button green background
- Change "Kontak" to a green filled button (WhatsApp-like) but keep typography and sizing consistent.
- Keep "Kunjungi" as red primary.
- Do not change button behavior; only styling.

Constraints:
- Do not modify any queries, caching, or business logic.
- Do not touch public sales page or dashboard.
- No new components unless purely local and minimal.

Deliverable:
- Cards are visually aligned.
- Car blue cards are clickable to sales subdomain car detail.
- "Kontak" button is green filled.
- Only homepage Sales cards component/style changed.

### [x] P3.3.51 - IMPROVEMENT MAIN PAGE
STRICT UI MICRO PATCH — MAIN PAGE ONLY

Scope clarification (IMPORTANT):
- This change applies ONLY to the MAIN PAGE of MobilHub (/).
- Do NOT apply this change to Sales Page, Dashboard, Admin pages, or any other route.

Task:
Clamp the Sales description text to exactly 1 line with ellipsis on the MAIN PAGE Sales cards section only.

Rules:
- Change ONLY text styling (CSS / utility classes).
- Do NOT modify any data fetching, queries, or business logic.
- Do NOT change any layout outside the Sales cards on the MAIN PAGE (/).
- Do NOT affect Sales Page sidebar, Sales Profile page, or Dashboard.
- Keep performance identical (no extra JS, no re-render cost).

Implementation:
- Locate the Sales description text inside the Sales card component used on the MAIN PAGE.
- Apply single-line truncation:
  - CSS:
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  - OR Tailwind: line-clamp-1 / truncate (whichever is already used in the project).
- Ensure responsive behavior remains correct.

Acceptance:
- Sales description shows only 1 line with "…" if overflowed.
- Only MAIN PAGE is affected.
- Card heights are visually consistent.
- No other UI or page behavior changes.

### [] P3.3.52 - IMPROVEMENT MAIN PAGE
Fix homepage sales list so ADMIN does not appear.

Scope: MAIN PAGE (/) data query only. Do not change UI. Do not touch dashboard or sales page.

Task:
- In the query that fetches Sales shown on homepage, add filters:
  - Sales.isEnabled = true
  - related User.role = 'SALES'
- Preserve existing ordering, pagination, and response shape.
- Keep query minimal and fast (select only required fields).

Acceptance:
- Admin accounts never appear on homepage Sales cards.
- Only enabled SALES accounts appear.
- No performance regression.

### [] P3.3.53 - IMPROVEMENT MAIN PAGE
Add minimal logic so Sales without any cars are NOT shown on the MAIN PAGE (/) Sales cards section.

Scope:
- MAIN PAGE (/) data query only.
- Do NOT change UI/layout.
- Do NOT touch sales page or dashboard pages.
- Keep it super fast (no extra queries, no full scans).

Task:
1) Locate the query that fetches Sales cards for the MAIN PAGE.
2) Add filters:
   - Sales.isEnabled = true
   - related User.role = 'SALES'
   - Sales must have at least 1 car: cars: { some: <existing car visibility filter> }
     Examples:
       cars: { some: { isActive: true } }
     or if you have status/published:
       cars: { some: { status: 'PUBLISHED' } }
   - Keep existing ordering/take/select the same.

3) Ensure performance:
   - Do NOT fetch counts.
   - Do NOT fetch all cars; still fetch top 1-2 cars per sales as before.
   - If needed, ensure index on Car.salesId and Car.isActive/status (but do not change other models).

Acceptance:
- Sales with 0 cars never appears on MAIN PAGE.
- Enabled sales with cars still appear.
- No UI changes and no perf regression.
- Only homepage query file changed.

### [x] P3.3.54 - IMPROVEMENT SALES PAGE
STRICT UI CHANGE — SALES PAGE (DETAIL CAR) ONLY

Add:
1) SAME footer as Sales Page
2) Sticky header on Car Detail page

Scope (VERY IMPORTANT):
- Applies ONLY to Sales subdomain Car Detail page (e.g. {slug}.mobilhub.id/car/[id])
- Do NOT apply to:
  - Main MobilHub homepage (/)
  - Sales Profile / Listing page
  - Dashboard / Admin pages
- Do NOT touch any data fetching or business logic.
- Must remain SUPER FAST (no new API calls).

TASKS

A) Footer (reuse only)
1) Locate the footer component already used on the Sales Page.
2) Reuse/import the SAME footer component in the Car Detail page.
3) Render it at the very bottom of the Car Detail page.
4) Footer must:
   - Not introduce new network requests
   - Not cause horizontal overflow
   - Match spacing/padding of Sales Page footer

B) Sticky Header on Car Detail
1) Make the existing header on the Car Detail page sticky.
2) Implementation rules:
   - Use CSS only (position: sticky; top: 0;)
   - Add proper z-index so it stays above content
   - Add background color (white/blur) so content behind doesn’t bleed through
   - Do NOT change header content or layout
3) Ensure:
   - No layout shift
   - No extra JS
   - Works on mobile & desktop
   - Does not overlap footer

PERFORMANCE RULES
- No new API calls
- No new state managers
- No scroll listeners
- No revalidation or refresh
- No client-side effects

ACCEPTANCE
- Car Detail page has:
  - Sticky header
  - Same footer as Sales Page
- Everything else remains unchanged.
- No performance regression.
- No impact to other pages.

DELIVERABLE
- List only the files changed for:
  - Sales subdomain Car Detail page
  - Footer import
- Confirm no other files/pages were touched.

### [x] P3.3.54.1 - IMPROVEMENT SALES PAGE
- header harusnya sticky detail car  http://localhost:3000/car/17-honda-rs-2013

### [x] P3.3.54.2 - IMPROVEMENT SALES PAGE
- add whatsapp floating button in detail car, like sales page (no touch anything else)

### [X] P3.3.55 - IMPROVEMENT MAIN PAGE MOBILHUB
Fix the mobile fast-scroll blank white issue on the MAIN PAGE (/) only.
When user scrolls quickly on phone, sections appear as blank white until a second scroll. Must be fixed.
Do NOT change any other pages. Keep performance fast.

Likely causes:
- Sections are conditionally rendered only after IntersectionObserver/inView triggers (return null before inView).
- Dynamic imports/Suspense without fallback height cause blank areas.
- Animations (e.g. Framer Motion whileInView) set initial opacity/translate causing invisible content until viewport triggers.

GOALS
1) No blank white gaps on fast scroll (mobile).
2) Sections may still lazy-load heavy content, BUT must render a placeholder of stable height immediately.
3) Maintain speed: do not remove all lazy loading, just prevent empty render.

SCOPE (STRICT)
- Only the main page (app/page.tsx and components used ONLY by main page sections).
- Do NOT touch dashboard, sales subdomain pages, or APIs.
- No heavy new libraries.

TASKS
A) Identify sections that do `if (!inView) return null` or mount content only after observer triggers.
- Replace "return null" with a lightweight placeholder skeleton container that has:
  - min-height / fixed height matching the section’s typical height
  - background/spacing consistent
  - so layout is never blank.
- Once inView, replace placeholder with real content.

B) If using Framer Motion / whileInView:
- Ensure content is not fully invisible before inView on mobile.
- For example:
  - initial should not be opacity:0 with no fallback.
  - Or set `viewport={{ once: true, amount: 0.1 }}` and ensure SSR shows a visible placeholder.
- Prefer: show a visible skeleton while animation waits.

C) If using dynamic import / Suspense:
- Add fallback that has a stable height (skeleton) so scroll doesn’t show blank.
- Ensure fallback renders immediately on SSR.

D) Prevent layout shift due to images:
- Ensure images in main page sections reserve space:
  - set width/height or aspect-ratio
  - use placeholder styling
- This avoids white gaps while images load.

E) Mobile-specific safeguard:
- Ensure main page root has no accidental overflow/paint issues.
- Avoid content-visibility: auto (if used) on critical sections on mobile, or ensure it has contain-intrinsic-size.

ACCEPTANCE
- On mobile, fast scroll down never shows blank white sections.
- Instead shows skeleton/placeholder instantly, then content appears.
- No changes to other pages.
- Performance remains fast (still lazy load heavy parts).
Deliverable: list only files changed related to main page.

### [X] P3.3.56 - IMPROVEMENT MAIN PAGE MOBILHUB
STRICT PACKAGE CONTENT UPDATE — BULLET LIST ONLY

SCOPE (LOCKED):
- Update ONLY the package bullet list content (features list).
- Do NOT modify layout, structure, pricing, CTA buttons, or any other text.
- Do NOT touch logic, data fetching, caching, API routes, or performance.
- Do NOT refactor components.
- Do NOT add new features.
- Do NOT remove existing features beyond what is explicitly listed below.

TASK:
Replace the CURRENT package bullet lists with the following FINAL APPROVED content.

========================
GROWTH — Rp 99.000 / bulan
========================
Bullet list (replace exactly):

- 1 profil sales publik aktif
- Maksimal 10 listing mobil
- Maksimal 6 foto per mobil
- Dashboard leads (lihat lead masuk)
- Bagikan profil sales ke calon pembeli

Notes:
- Leads are READ-ONLY.
- Do NOT expose update status, follow-up, filter, export, or promo features in Growth.

========================
BUSINESS — Rp 199.000 / bulan
========================
Bullet list (replace exactly):

- 1 profil sales publik aktif
- Maksimal 50 listing mobil
- Maksimal 10 foto per mobil
- Bisa tambah promo mobil
- Custom subdomain (namasales.mobilhub.id)
- Dashboard leads lengkap
- Update status lead
- Follow-up lead langsung dari dashboard
- Filter & sortir leads
- Export leads
- Bagikan profil sales ke calon pembeli

========================
ENTERPRISE — Rp 299.000 / bulan
========================
Bullet list (replace exactly):

- 1 profil sales publik aktif
- Maksimal 300 listing mobil
- Maksimal 20 foto per mobil
- Bisa tambah promo mobil
- Custom subdomain (namasales.mobilhub.id)
- Dashboard leads lengkap
- Update status lead
- Follow-up lead langsung dari dashboard
- Filter & sortir leads
- Export leads
- Bagikan profil sales ke calon pembeli

ABSOLUTE RULES (CRITICAL):
- DO NOT change any other copy outside the bullet lists.
- DO NOT change headings, descriptions, prices, badges, or highlights.
- DO NOT introduce or remove any UI elements.
- DO NOT change feature availability logic.
- Performance must remain EXACTLY the same.

ACCEPTANCE CRITERIA:
- Only the bullet list text for each package is updated.
- No visual or behavioral regression.
- No performance impact.
- All other parts of the page remain identical.

DELIVERABLE:
- List the file(s) where bullet list text was updated.
- Confirm no other changes were made.

### [x] P3.3.57 - IMPROVEMENT MAIN PAGE MOBILHUB
CRITICAL FIX — PRICING BULLET LIST MUST MATCH FINAL SPEC

PROBLEM:
Old and deprecated feature bullets are still visible in pricing cards.
This is NOT acceptable.

SCOPE (LOCKED & STRICT):
- ONLY modify the pricing package bullet lists.
- REMOVE all deprecated bullets.
- REPLACE bullet lists entirely.
- Do NOT append.
- Do NOT modify layout, pricing, CTA, badges, or styling.
- Do NOT touch logic, API, caching, or performance.
- Do NOT introduce any new feature text beyond what is explicitly listed.

TASK:
1. Find ALL sources of pricing package bullet lists (desktop + mobile).
2. Remove ALL existing bullet items for Growth, Business, and Enterprise.
3. Replace them EXACTLY with the following content.
4. Ensure NO other bullet text remains visible.

========================
GROWTH — Rp 99.000 / bulan
========================
FINAL bullet list (ONLY these):

- 1 profil sales publik aktif
- Maksimal 10 listing mobil
- Maksimal 6 foto per mobil
- Dashboard leads (lihat lead masuk)
- Bagikan profil sales ke calon pembeli

EXPLICITLY REMOVE from Growth:
- Update status lead
- Follow-up lead
- Filter & sortir leads
- Promo katalog
- Custom subdomain
- Any mention of WhatsApp management

========================
BUSINESS — Rp 199.000 / bulan
========================
FINAL bullet list (ONLY these):

- 1 profil sales publik aktif
- Maksimal 50 listing mobil
- Maksimal 10 foto per mobil
- Bisa tambah promo mobil
- Custom subdomain (namasales.mobilhub.id)
- Dashboard leads lengkap
- Update status lead
- Follow-up lead langsung dari dashboard
- Filter & sortir leads
- Export leads
- Bagikan profil sales ke calon pembeli

EXPLICITLY REMOVE:
- Prioritas tampilan katalog
- Any activity history wording
- Any automation wording

========================
ENTERPRISE — Rp 299.000 / bulan
========================
FINAL bullet list (ONLY these):

- 1 profil sales publik aktif
- Maksimal 300 listing mobil
- Maksimal 20 foto per mobil
- Bisa tambah promo mobil
- Custom subdomain (namasalesales.mobilhub.id)
- Dashboard leads lengkap
- Update status lead
- Follow-up lead langsung dari dashboard
- Filter & sortir leads
- Export leads
- Bagikan profil sales ke calon pembeli

FINAL VALIDATION (MANDATORY):
- Compare rendered UI with this specification.
- If ANY extra bullet appears, remove it.
- Output list of files modified.
- Confirm no other text or logic was changed.

### [x] P3.3.58 - IMPROVEMENT MAIN PAGE MOBILHUB
STRICT HERO STRUCTURE & COPY FIX — MAIN PAGE MOBILHUB ONLY (/)

GOAL:
Adjust the HERO text hierarchy so the approved subheadline appears directly under the main headline, with correct visual emphasis.

FINAL APPROVED COPY (DO NOT MODIFY TEXT):

Headline (H1):
"Closing Lebih Banyak"

Subheadline (H2 / Strong):
"Karena peluang terjaga dan follow-up leads terkontrol"

Body text (unchanged, exact text):
"Semua lead terkumpul rapi dalam satu dashboard. Follow-up jelas dan terarah. Kamu fokus ngejar closing, bukan kehilangan peluang."

TASK DETAILS:
1. Move the sentence:
   "Karena peluang terjaga dan follow-up leads terkontrol"
   so it appears IMMEDIATELY below "Closing Lebih Banyak".

2. Style rules for the subheadline:
   - Font size smaller than the main headline.
   - Still bold / strong emphasis.
   - Same font family as the hero.
   - No color change.

3. Keep the body paragraph exactly as-is and positioned below the subheadline.

ABSOLUTE RULES (CRITICAL):
- DO NOT change layout structure outside the hero text hierarchy.
- DO NOT change spacing system except what is strictly required to insert the subheadline.
- DO NOT change font family, colors, gradients, background, buttons, or CTAs.
- DO NOT change CTA text, links, or behavior.
- DO NOT add animations, transitions, or JS.
- DO NOT change data fetching, caching, or rendering logic.
- DO NOT touch any other section or page.
- Performance must remain IDENTICAL (no new re-renders, no new components).

SCOPE LOCK:
- Main page (/) ONLY.
- Hero section text hierarchy ONLY.

ACCEPTANCE CRITERIA:
- "Closing Lebih Banyak" remains the largest text.
- The subheadline appears directly below it, smaller but bold.
- Body text remains unchanged.
- The only visible change is text hierarchy & copy placement.
- Page load speed remains the same.

DELIVERABLE:
- Confirm which hero file/component was edited.
- Confirm no other UI or logic was modified.

### [X] P3.3.59 - IMPROVEMENT MAIN PAGE MOBILHUB
ADD FLOATING WHATSAPP BUTTON — MAIN PAGE ONLY (/) — NO OTHER CHANGES

GOAL:
Add a single floating WhatsApp button on the MAIN PAGE (/) of MobilHub only.
It must open WhatsApp chat to 6287881965858 with a prefilled message.

WHATSAPP TARGET:
Phone: 6287881965858

PREFILLED MESSAGE (URL-ENCODE IT):
"Halo MobilHub, saya mau tanya soal paket dan cara mulai. Saya tertarik untuk coba MobilHub. Link halaman: {current_url}"

Implementation details:
- Construct WA link using: https://wa.me/6287881965858?text=...
- In browser, include current page URL in the text.
- If running on server, safely fall back to "https://mobilhub.id/".
- Use encodeURIComponent for the text query.

UI REQUIREMENTS:
- Floating button fixed at bottom-right.
- Visible on mobile and desktop.
- Use existing theme (do not introduce new design system).
- Simple circular button with WhatsApp icon (or "WA" text if no icon available).
- Add accessible label: aria-label="Chat WhatsApp MobilHub"
- Add title attribute: "Chat WhatsApp MobilHub"
- Open in new tab with rel="noreferrer"

STRICT RULES:
- MAIN PAGE ONLY (/) — do NOT add this button globally to all pages.
- Do NOT modify any other layout, spacing, typography, or copy.
- Do NOT change any data fetching, caching, rendering strategy, or performance logic.
- Do NOT add new libraries.
- Minimal code, minimal CSS/Tailwind.
- No animations.
- Ensure it does not block other UI (keep safe margin from edges).

DELIVERABLE:
- List the exact file(s) changed.
- Confirm only the floating WA button was added and only on main page (/).

### [X] P3.3.60 - IMPROVEMENT MAIN PAGE MOBILHUB
ADD FLOATING WHATSAPP BUTTON — MAIN PAGE ONLY (/) — MATCH SALES PAGE STYLE — NO OTHER CHANGES

GOAL:
Add a floating WhatsApp button on the MAIN PAGE (/) of MobilHub only, and make its style EXACTLY consistent with the existing floating WhatsApp button used on the public Sales Page.

WHATSAPP TARGET:
Phone: 6287881965858

PREFILLED MESSAGE (must be URL-encoded with encodeURIComponent):
"Halo MobilHub, saya mau tanya soal paket dan cara mulai. Saya tertarik untuk coba MobilHub."

WA LINK:
Use https://wa.me/6287881965858?text=...

STYLE REQUIREMENT (CRITICAL):
- The floating button MUST reuse the SAME component OR the SAME CSS/Tailwind classes as the Sales Page floating WhatsApp button.
- Do NOT recreate a new style from scratch if the Sales Page already has a component for it.
- If Sales Page uses a shared component (e.g., FloatingWhatsAppButton), import and reuse it.
- If Sales Page has the styling inline, extract ONLY the button portion into a shared component and reuse it in both places WITHOUT changing appearance on Sales Page.

SCOPE LOCK:
- Main page (/) ONLY.
- Do NOT add globally (no root layout injection).
- Do NOT change Sales Page behavior or appearance (must remain identical).
- Do NOT change any other layout, copy, sections, CTA buttons, pricing, or package bullets.
- Do NOT change any data fetching, caching, server actions, or performance-related code.
- Do NOT add new libraries.
- Minimal diff.

IMPLEMENTATION DETAILS:
- Determine current URL on client safely:
  - Use window.location.href when available.
  - Fallback to "https://mobilhub.id/" if window is undefined.
- Ensure accessibility:
  - aria-label="Chat WhatsApp MobilHub"
  - title="Chat WhatsApp MobilHub"
- Open in new tab:
  - target="_blank" rel="noreferrer"

VALIDATION (MANDATORY):
- Visually compare the floating WA button on MAIN PAGE with Sales Page:
  - Same size
  - Same color
  - Same icon
  - Same shadow/border radius
  - Same position and spacing from edges
- Confirm it only appears on MAIN PAGE (/), not on dashboard/admin/sales pages.

DELIVERABLE:
- List the file(s) changed.
- Mention the existing Sales Page WA floating button source file you reused.
- Confirm no other changes were made and performance is unaffected.

### [x] P3.4.1 - IMPROVEMENT DASHBOARD ADMIN
KONTEKS:
Di page admin Sales (aksi “Tandai PAID & Aktifkan User”), setelah aktivasi sukses sistem menampilkan kartu hijau:
“Akun diaktifkan. Kirim tautan ini ke sales untuk membuat password: <invite link> …”
Di laptop OK, tapi di HP kartu hijau muncul sebentar lalu ke-replace oleh banner “Sales sudah aktif”.
Ini BUG prioritas state/render.

GOAL:
Kartu hijau hasil aktivasi (invite link) HARUS stabil tampil sampai user dismiss.
Banner “Sales sudah aktif” hanya boleh tampil jika TIDAK ada activationResult.

ATURAN KERAS (PERFORMA / NGEBUT):
- JANGAN tambah refetch/polling tambahan.
- JANGAN tambah router.refresh/mutate baru.
- JANGAN ubah query fetching yang sudah ada.
- Patch harus O(1) di render (cuma kondisi if).
- sessionStorage hanya dipakai saat sukses aktivasi & saat mount (1x), bukan loop.
- Jangan bikin efek samping yang memicu rerender berlebihan.

ATURAN KERAS (SCOPE):
- JANGAN ubah logic bisnis aktivasi, API, token, endpoint.
- JANGAN ubah layout besar, styling, atau copy text (kecuali sangat perlu untuk prioritas).
- Fokus hanya pada state notif/banner agar tidak saling menimpa dan tidak flicker.

IMPLEMENTASI WAJIB:
1) Tambahkan state “activationResult” (atau nama setara) untuk menyimpan hasil aktivasi:
   - inviteUrl (link token)
   - expiresAt (optional)
   - email login (optional)
   State ini di-set HANYA saat aktivasi sukses dari response yang sama yang sekarang dipakai untuk kartu hijau.

2) Prioritas render:
   - IF activationResult != null => render kartu hijau “Akun diaktifkan + invite link”.
     Jangan render banner “Sales sudah aktif” sama sekali.
   - ELSE IF sales/user aktif => render “Sales sudah aktif”.

3) Perbaiki semua useEffect / handler yang auto set “Sales sudah aktif”:
   - Jika ada kode semacam:
     useEffect(() => { if (sales.isActive) setBanner("Sales sudah aktif") }, [sales.isActive])
     UBAH jadi:
     if (sales.isActive && !activationResult) setBanner(...)
   - Pastikan activationResult tidak di-reset oleh refetch result.

4) Jika bug terjadi karena remount di mobile (state hilang):
   - Simpan activationResult ke sessionStorage dengan key unik per salesId/userId saat sukses aktivasi.
   - Restore sekali saat mount (cek key, parse, setActivationResult).
   - Saat user dismiss kartu hijau: setActivationResult(null) + sessionStorage.removeItem(key).
   - Jangan pakai localStorage.

OUTPUT YANG DIHARAPKAN:
- Di HP setelah aktivasi:
  kartu hijau hasil aktivasi tampil stabil (tidak hilang, tidak terganti).
- Setelah dismiss:
  jika sales aktif, barulah banner “Sales sudah aktif” boleh muncul.
- Tidak ada request tambahan, tidak ada refresh tambahan, performa tetap NGEBUT.

CATATAN:
Lakukan patch minimal pada komponen yang menampilkan notif/banner di halaman admin sales. Jangan sentuh file lain yang tidak terkait.

### [x] P3.4.2 - IMPROVEMENT MAIN PAGE MOBILHUB
WAJIB SUPER NGEBUT + SCOPE KETAT

TASK:
Di main page MobilHub, section pricing (Growth/Business/Enterprise), tampilkan “harga normal” di atas harga yang sekarang, dengan style dicoret (strikethrough).
Harga yang sekarang (Rp 99.000 / bulan, Rp 199.000 / bulan, Rp 299.000 / bulan) tetap jadi harga utama (promo).

HARGA NORMAL (DICORET):
- Growth: Rp 149.000
- Business: Rp 249.000
- Enterprise: Rp 399.000

ATURAN KERAS:
- JANGAN ubah apapun selain menambahkan baris “harga normal dicoret” di atas harga existing.
- JANGAN ubah teks lain, benefit list, badge “Paling Populer”, tombol, spacing besar, layout, atau styling utama.
- JANGAN tambah request API/fetch, JANGAN tambah refetch, JANGAN tambah state/logic berat.
- Harus tetap super ngebut: perubahan cuma render UI + data config statis.

IMPLEMENTASI MINIMAL:
- Jika pricing cards berasal dari array/konfigurasi plan:
  1) Tambahkan field `originalPrice` (harga normal) untuk tiap plan (hardcode di file yang sama).
  2) Render `originalPrice` tepat DI ATAS harga existing.
- Style `originalPrice`:
  - text kecil (mis: text-sm)
  - warna muted/abu (mis: text-gray-500 atau text-muted-foreground sesuai sistem)
  - `line-through`
  - jarak rapih (mis: mb-1) tapi jangan mengubah struktur besar.
- Pastikan tetap responsif di mobile (tidak overflow), dan tidak mengubah behavior existing.

OUTPUT YANG DIHARAPKAN:
Setiap card:
- menampilkan harga normal dicoret di atas
- lalu menampilkan harga promo existing seperti sekarang
Tidak ada perubahan lain.

### [x] P3.4.3 - IMPROVEMENT DASHBOARD
TASK:
Di fitur "Tambah Foto Mobil", ubah agar user bisa memilih BANYAK foto sekaligus dari gallery HP / device (multi-select).

ATURAN KERAS:
- JANGAN ubah flow upload yang sudah ada.
- JANGAN ubah API endpoint, backend logic, atau database schema.
- JANGAN tambah library baru.
- Fokus hanya ke input file + handling array di UI.
- Pastikan tetap ngebut (tidak ada request tambahan, tidak ada refetch ekstra).

IMPLEMENTASI:
1) Pada input file:
   - Tambahkan atribut `multiple` pada `<input type="file" />`.
   - Pastikan `accept="image/*"` tetap ada (jika sudah ada).
2) Saat handle `onChange`:
   - Terima `FileList` → ubah ke array (`Array.from(files)`).
   - Loop upload menggunakan logic upload yang SUDAH ADA sekarang (reuse function yang sama).
   - Urutan upload sesuai urutan file dipilih.
3) UI behavior:
   - Setelah user memilih banyak foto, tampilkan preview/loading seperti sekarang (per foto).
   - Jangan ubah layout, styling, atau UX yang sudah ada.
4) Error handling:
   - Jika satu foto gagal upload, foto lain tetap lanjut (best-effort).
   - Jangan batalkan semua upload hanya karena 1 error.

OUTPUT:
- User bisa multi-select foto dari gallery HP / desktop.
- Upload berjalan normal seperti sebelumnya.
- Tidak ada perubahan behavior lain.

Verification steps:
- Buka form mobil (Tambah/Edit), klik "Tambah Foto", pilih beberapa foto sekaligus -> semua ter-upload dan muncul di galeri.
- Pilih campuran file invalid (mis: >10MB) + foto valid -> foto valid tetap lanjut ter-upload (best-effort) dan error tampil.
- Jalankan `npm run typecheck` dan `npm test`.

CATATAN:
Patch harus minimal dan hanya di komponen "Tambah Foto Mobil".

### [x] P3.4.4 - IMPROVEMENT MAIN PAGE MOBILHUB
KONTEKS
Tambahkan 3 halaman/legal content di MobilHub:
1) FAQ
2) Terms & Conditions
3) Privacy Policy

INI HANYA PENAMBAHAN KONTEN/PAGE. JANGAN UBAH APA PUN YANG SUDAH ADA.

ATURAN KERAS (WAJIB)
- JANGAN ubah layout/section/logic yang sudah ada.
- JANGAN refactor besar-besaran.
- JANGAN ubah routing/page lain yang sudah berjalan.
- JANGAN tambah fetch/request API apa pun (semua statis), harus tetap NGEBUT.
- JANGAN tambah library baru.
- Harus responsive di HP: tidak overflow horizontal, container min-w-0, text wrap rapi.
- Styling harus sesuai theme MobilHub yang sudah ada (merah/dark/neutral). Gunakan class/util yang sudah dipakai di project.

OUTPUT YANG DIBUAT
A) Buat 3 route page statis:
- /faq
- /terms
- /privacy

B) Tambahkan link di FOOTER (atau area link legal yang sudah ada) ke:
FAQ | Terms | Privacy
Catatan: Jika footer belum ada atau tidak ada slot legal links, tambahkan minimal link group kecil TANPA mengubah struktur besar. Jangan mengutak-atik header/hero/section lain.

C) Konten harus persis seperti di bawah ini (jangan parafrase, jangan ubah kata-kata kecuali formatting dasar seperti heading/list).

KONTEN /faq (FAQ – MobilHub)
Title: "FAQ – MobilHub"
Content:

Apa itu MobilHub?
MobilHub adalah platform profil sales mobil profesional untuk menampilkan katalog mobil, promo, menerima leads, dan mengarahkan calon pembeli langsung ke WhatsApp untuk mempercepat closing.

Apakah MobilHub menjual mobil atau dealer resmi?
Bukan.
MobilHub adalah platform untuk sales mobil. MobilHub bukan dealer, showroom, atau penjual kendaraan.

Leads masuk ke mana?
Semua leads diarahkan langsung ke WhatsApp sales, tanpa perantara, sehingga komunikasi lebih cepat dan peluang closing lebih tinggi.

Apa bedanya paket Growth, Business, dan Enterprise?
- Growth: Untuk sales yang ingin mulai tampil profesional dan menerima leads.
- Business: Untuk sales yang membutuhkan fitur lebih lengkap.
- Enterprise: Untuk kebutuhan tim atau skala besar.
Detail fitur dapat dilihat di halaman harga MobilHub.

Apakah saya perlu website sendiri?
Tidak.
Profil MobilHub Anda sudah bisa digunakan sebagai halaman personal dan siap dibagikan ke WhatsApp maupun media sosial.

Apakah MobilHub mengambil komisi dari penjualan?
Tidak.
MobilHub tidak mengambil komisi dari transaksi penjualan mobil.

Apa yang terjadi jika langganan saya berakhir?
Jika langganan berakhir, profil dapat dinonaktifkan sementara.
Data tidak langsung dihapus dan dapat diaktifkan kembali saat berlangganan ulang.

KONTEN /terms (Terms & Conditions – MobilHub)
Title: "Terms & Conditions – MobilHub"
Terakhir diperbarui: (biarkan placeholder teks ini apa adanya) "Terakhir diperbarui: _(isi tanggal)_"

Dengan menggunakan layanan MobilHub, Anda menyetujui syarat dan ketentuan berikut:

1. Layanan
MobilHub adalah platform digital yang menyediakan profil sales mobil untuk menampilkan katalog, promo, dan menerima leads ke WhatsApp.
MobilHub tidak menjual kendaraan dan tidak terlibat dalam transaksi jual beli mobil.

2. Tanggung Jawab Pengguna
Pengguna bertanggung jawab penuh atas:
- Informasi kendaraan yang ditampilkan
- Harga, promo, dan ketersediaan mobil
- Seluruh komunikasi dan transaksi dengan pembeli

3. Pembatasan Tanggung Jawab
MobilHub tidak bertanggung jawab atas:
- Kerugian finansial
- Penipuan atau sengketa
- Kesalahan informasi yang ditampilkan oleh sales

4. Langganan & Pembayaran
- Beberapa fitur memerlukan langganan berbayar
- MobilHub berhak menonaktifkan akun jika terjadi pelanggaran atau pembayaran tidak diselesaikan
- Kebijakan refund mengikuti ketentuan yang berlaku

5. Penonaktifan Akun
MobilHub berhak menonaktifkan akun atau menghapus konten jika ditemukan pelanggaran atau penyalahgunaan layanan.

6. Perubahan Ketentuan
MobilHub dapat memperbarui syarat dan ketentuan sewaktu-waktu.
Perubahan akan diberlakukan setelah dipublikasikan di platform.

KONTEN /privacy (Privacy Policy – MobilHub)
Title: "Privacy Policy – MobilHub"
Terakhir diperbarui: (biarkan placeholder teks ini apa adanya) "Terakhir diperbarui: _(isi tanggal)_"

MobilHub berkomitmen untuk menjaga privasi dan keamanan data pengguna.

Data yang Dikumpulkan
MobilHub dapat mengumpulkan data berupa:
- Nama
- Nomor WhatsApp
- Alamat email
- Informasi kendaraan
- Aktivitas penggunaan platform

Penggunaan Data
Data digunakan untuk:
- Menyediakan dan mengelola layanan MobilHub
- Menghubungkan calon pembeli dengan sales
- Peningkatan kualitas layanan

Perlindungan Data
- MobilHub tidak menjual data pengguna ke pihak ketiga
- Data disimpan dengan standar keamanan yang wajar dan sesuai praktik industri

Pihak Ketiga
MobilHub dapat menggunakan layanan pihak ketiga (seperti hosting atau analitik) untuk operasional, tanpa menyalahgunakan data pribadi pengguna.

Hak Pengguna
Pengguna berhak untuk:
- Memperbarui data pribadi
- Meminta penghapusan akun
- Menghubungi MobilHub terkait privasi data

Kontak
Untuk pertanyaan terkait privasi dan data, silakan hubungi:
ryzens.dev@gmail.com

IMPLEMENTASI UI (WAJIB, TEMA & RESPONSIVE)
- Gunakan layout page yang konsisten dengan halaman statis lain (jika ada).
- Container max width (mis: max-w-4xl) + padding responsive (px-4 sm:px-6).
- Typography rapi: heading, subheading, list bullet, line-height enak dibaca.
- Background/foreground sesuai theme existing.
- Pastikan mobile: `min-w-0` dan tidak ada overflow horizontal.

CHECKLIST SEBELUM SELESAI
- Route /faq, /terms, /privacy bisa diakses dan tampil rapi di HP & desktop.
- Footer memiliki link ke ketiga halaman (FAQ | Terms | Privacy).
- Tidak ada perubahan lain di file/komponen di luar kebutuhan penambahan ini.
- Tidak ada penambahan request API, tetap super ngebut.

Verification steps:
- Buka `/faq`, `/terms`, `/privacy` -> konten tampil rapi (mobile & desktop) dan tidak overflow horizontal.
- Buka Home `/` -> footer menampilkan link `FAQ | Terms | Privacy` dan semua link bisa diklik.
- Jalankan `npm run typecheck` dan `npm test`.

### [x] P3.4.5 - IMPROVEMENT MAIN PAGE MOBILHUB
SCOPE KECIL: UI LEGAL PAGES ONLY
HANYA UBAH TAMPILAN (SPACING/TYPOGRAPHY) + FAQ JADI ACCORDION SMOOTH.
JANGAN UBAH KONTEN TEKS (isi kalimat harus sama persis).

TARGET:
- /faq -> FAQ harus jadi accordion UI (smooth, ringan, responsive).
- /terms dan /privacy -> rapihin typography: jarak antar paragraf/list jangan kejauhan, lebih padat tapi tetap nyaman dibaca.
- Semua harus tetap ngebut: no fetch, no library, no rerender berat.

ATURAN KERAS:
- JANGAN ubah routing/middleware lagi.
- JANGAN ubah layout besar website lain.
- JANGAN tambahkan dependency UI library.
- JANGAN ubah copywriting/isi teks (kata-per-kata sama, hanya markup/struktur html untuk accordion dan spacing).
- Pastikan mobile: tidak overflow horizontal, container min-w-0, text wrap rapi.

IMPLEMENTASI UI (WAJIB):
1) Buat komponen layout statis sederhana yang dipakai di 3 halaman (boleh inline di masing-masing page kalau paling minimal):
   - Container: max-w (mis: max-w-3xl atau max-w-4xl), padding responsive (px-4 sm:px-6), margin-top wajar.
   - Typography rapih & lebih padat:
     - Heading: text-xl/2xl
     - Paragraf: leading-relaxed tapi spacing antar paragraf jangan besar (gunakan space-y-3 / space-y-4, bukan space-y-6/8).
     - List: list-disc, pl-5, space-y-1.

2) /faq ACCORDION:
   - Implementasi accordion manual (tanpa library).
   - Data FAQ: pakai array of {q, a} dari teks yang sudah ada.
   - Single-open: hanya 1 item terbuka pada satu waktu.
   - Default: semua tertutup.
   - Header: button full width, align left, ada icon chevron (SVG inline) rotate saat open.
   - Content: animasi ringan CSS (transition) untuk height/opacity.
     - Gunakan grid trick: `grid grid-rows-[0fr]` -> open `grid-rows-[1fr]` + `transition-all`
       atau `max-h` dengan overflow-hidden (pilih yang paling smooth & minimal).
   - Style sesuai theme:
     - Card accordion: border tipis + rounded (sesuai komponen lain), background neutral.
     - Saat open: border/teks aksen merah (gunakan class theme existing).
   - Aksesibilitas:
     - aria-expanded pada button
     - aria-controls id unik

3) Terms/Privacy:
   - Struktur konten tetap sama, hanya rapikan:
     - Kurangi jarak antar section
     - Gunakan heading h2/h3 lebih jelas
     - List lebih rapat
   - Jangan membuat halaman terlalu panjang secara visual (spasi kebesaran).

OUTPUT CHECK:
- /faq tampil accordion smooth.
- /terms & /privacy lebih rapi, spacing tidak kejauhan.
- Tidak ada perubahan di luar 3 page ini.
- Tetap super ngebut (statis, no fetch, no libs).

Verification steps:
- Buka `/faq` -> accordion bisa buka/tutup smooth dan hanya 1 item terbuka pada satu waktu.
- Buka `/terms` dan `/privacy` -> typography lebih padat (list rapat, jarak antar paragraf tidak kejauhan), tidak overflow horizontal di mobile.
- Jalankan `npm run typecheck` dan `npm test`.


### P4 â€” Docs / Ops
- [ ] Add README (local run, env, prisma migrate, deploy)
- [ ] Add Operations runbook (incident: â€œlemotâ€, error spikes, DB issues)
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
- 2025-12-14: P3 quick fixes (Home package explanation + signup popup + tagline, admin add-sales error, unpaid sales hidden on public page, dashboard â€œUnlimitedâ€, public CTA copy)
- 2025-12-14: Leads follow-up Phase 1 (lead status + lastContactedAt, WhatsApp contact action, filters/sort)
- 2025-12-14: Fixed public unit availability sync (show only isAvailable cars on home/profile + revalidate paths on car mutations)
- 2025-12-14: Formatted OTR price input with thousand separators (dashboard car form)
- 2025-12-14: Re-themed site to MobilHub-style navy/blue + red CTA (home/public/dashboard)
- 2025-12-14: Updated public sales menu colors (white + red hover) and switched logos to new assets
- 2025-12-17: Fixed intermittent `Invalid CSRF token` on image uploads by ensuring requests use the freshly fetched CSRF token (not stale state)
- 2025-12-20: Added app loader pages (Next.js `loading.tsx`) using the shared `PageLoader` spinner (no SVG asset).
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
- 2025-12-20: Global branding refactor (Mobil360 â†’ MobilHub, mobil360.web.id â†’ mobilhub.id) without changing Supabase bucket config.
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
- 2025-12-24: P1.1 dashboard/admin structure-aware skeleton loaders (reusable skeleton components + column-accurate table skeletons).
- 2025-12-24: P1.2 fix dashboard skeleton mismatches by adding missing route-level `loading.tsx` for forms/tables and improving dashboard root loading shell.
- 2025-12-24: P1.3 align public sales listing skeleton with real `CarCard` layout (reduce CLS during client-side listing fetch).
- 2025-12-25: P3.2 car categories + detail tabs + share (vehicle condition/powertrain/specs/equipments, dashboard form editors, public filters + chips, detail spec cards + tabs, share button).
- 2025-12-25: P3.3 refactor car enums (BARU/BEKAS, BENSIN/LISTRIK) with legacy input normalization.
- 2025-12-25: P3.4 fix VehicleCondition/Powertrain TS mismatches (central parse helpers + remove string unions + enum-safe comparisons) and regenerate Prisma client.
- 2025-12-25: P3.5 remove custom enum constants and use Prisma enums everywhere (VehicleCondition/Powertrain).
- 2025-12-26: P3.6 new public car detail left layout (image grid + modal gallery + quick specs + Indonesian tabs) while keeping sales sidebar unchanged.
- 2025-12-26: P3.7 adjust car detail sizing (gallery aligned to left padding + full-width grid, quick specs as compact horizontal scroller).
- 2025-12-26: P3.8 polish car detail UI (gallery fills left column, desktop quick specs arrows, sidebar card bg-white).
- 2025-12-26: P3.9 adjust car detail rows (desktop header+gallery spans both columns; sidebar starts at specs/tabs).
- 2025-12-26: P3.10 car detail gallery polish (force landscape tiles + add left/right/bottom padding inside header+gallery card).
- 2025-12-29: P3.3.10 dashboard zero-loading (dashboard SSR never awaits Prisma, client cache+prefetch, mutation invalidation without `router.refresh`, auth-safe dashboard APIs).
- 2025-12-29: P3.3.11 fix dashboard edit pages stuck (await `params`, shared `useEditResource` + error boundary state to prevent infinite skeletons).
- 2025-12-29: P3.3.12 mobile dashboard perf/stuck fixes (retry 401 once, list pages show error+retry instead of infinite skeleton, touch prefetch on sidebar, prefetch car detail on Edit tap).
- 2025-12-29: P3.3.13 dashboard perf hotfix (remove webpush/SW/permission, lightweight bell badge via unread leads count, optimize detail APIs to reduce DB roundtrips).
- 2026-01-02: P3.4.3 multi-select upload untuk foto mobil (Tambah Foto Mobil).
- 2025-12-29: P3.3.14 leads badge clear + leads table status column width (mark seen endpoint + optimistic clear, prevent clipped status/action columns).
- 2025-12-29: P3.3.15 mobile UI bugfix pack (gallery arrows+swipe, WA phone normalize, filter sync fix, car detail header+sticky actions, rotate width snap, spacing tweaks).
- 2025-12-29: P3.3.17 promo per mobil (promo fields on Car + active promo logic + plan gating + promo section + enterprise countdown).
- 2026-01-02: P3.4.4 tambah halaman legal statis (/faq, /terms, /privacy) + link di footer.
- 2026-01-03: P3.4.5 rapikan UI legal pages + FAQ jadi accordion (tanpa ubah konten).

## Verification Steps (Manual)
- Refresh Home (`/`) with throttling (DevTools) and confirm loader appears.
- Navigate Dashboard pages (e.g. `/dashboard/cars` â‡„ `/dashboard/leads`) and confirm loader appears on route transitions when data is loading.
