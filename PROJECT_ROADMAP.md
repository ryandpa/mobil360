# Mobil360 — Roadmap

## Phase 1: Foundation (DONE)
- Security hardening: invites, CSRF everywhere, shared rate limit, env validation, CSP
- Minimal CI + tests
- Initial perf wins (public bundle, ISR, indexes)

## Phase 2: Production Performance & Observability (NOW)
- Add Speed Insights + server timing
- Optimize top 3 slow routes (p95) iteratively
- Add caching strategy for hot reads
- Improve API error standardization + requestId

## Phase 3: Scale
- Background jobs/queue for heavy tasks (image, notifications)
- Advanced roles/permissions if needed
- Better monitoring/alerting
