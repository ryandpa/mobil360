# Mobil360 — Operations / Runbook

## Environments
- Local
- Preview (Vercel preview deployments)
- Production (mobil360.web.id)

## Deploy Checklist
- CI green (lint/typecheck/build/tests)
- Prisma migrations applied (if schema changed)
- Env vars match `.env.example` (no missing)
- Verify auth flow + invite set password works

## Incident: “Web terasa lemot”
1) Check Vercel → Functions duration (p95/p99)
2) Identify slow routes/pages (top offenders)
3) Check DB: query patterns + index needs
4) Add caching / reduce SSR work / optimize middleware
5) Confirm improvement using Speed Insights + function duration trend

## Logging Rules
- Never log secrets, passwords, tokens.
- Prefer requestId correlation + structured error logs.
