---
name: Personal AI Job Assistant Architecture
description: Single-user Python/Django job aggregator — key decisions, flow, and gotchas
---

## What it is
A personal (single-user) job hunt assistant for a Python/Django fresher in India. NOT a public portal.

## Core flow
1. Scheduler starts 10s after boot, runs every 2 hours via `setInterval`
2. `runImport()` fetches from RemoteOK + WWR RSS (+ Adzuna/Jooble if keys present)
3. Each job is scored by `scoreJob()` in matcher.ts against hardcoded USER_PROFILE
4. `onConflictDoUpdate` on `source_url` prevents duplicates; match scores are updated on conflict
5. `rescoreUnscored()` also runs at end of each import to score any seeded/legacy jobs

## Key files
- `artifacts/api-server/src/services/importer.ts` — import + dedup logic
- `artifacts/api-server/src/services/matcher.ts` — USER_PROFILE + scoreJob()
- `artifacts/api-server/src/services/scheduler.ts` — 2-hour setInterval
- `artifacts/api-server/src/index.ts` — calls startScheduler() after server boot

## DB columns added to jobs table
- `match_score` integer
- `match_reasons` text[]
- `missing_skills` text[]
- `is_filtered` boolean (true = hidden from UI)
- `is_expired` boolean

**Why:** All are NOT NULL defaults to handle seeded data that had no match info.

## User profile (hardcoded in matcher.ts)
Skills: Python, Django, DRF, PostgreSQL, HTML, CSS, Bootstrap, Git
Experience: 0 years (fresher)
Locations: Remote, Kerala, Kochi, Bangalore, Chennai, Hyderabad, Pune, India
