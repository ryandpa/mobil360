# Mobil360 — Architecture Overview

## High-level
Browser
  → Next.js (App Router pages)
    → app/api/** (Route Handlers)
      → Prisma → Database
      → Supabase Storage (images)
    → NextAuth (session/JWT)
  → middleware.ts (rewrite / routing)

## Key Areas
- app/(public)/** : public pages (SEO + lead capture)
- app/(dashboard)/** : protected dashboard
- app/api/** : internal REST endpoints (CSRF on writes)
- lib/auth.ts : auth helpers
- lib/prisma.ts : Prisma client
- lib/csrf.ts : CSRF helpers
- lib/rate-limit.ts : shared rate limiting
- lib/invites.ts : invite token logic
- lib/env.ts : env validation

## Important Flows
- Admin activates/creates sales → generates invite URL → sales sets password → can login.
- All write actions require x-csrf-token.
- Upload image goes via internal API → optimized → stored in Supabase.
