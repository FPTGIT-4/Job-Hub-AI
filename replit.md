# DjangoJobs AI

AI-powered IT job portal for Python/Django/Backend developers in India — curated listings, filters, analytics dashboard, application tracker, and user auth.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/job-portal run dev` — run the frontend (port 19143)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter, TanStack Query, Tailwind v4, Shadcn UI, Framer Motion, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Auth: Simple Bearer token (base64 userId), SHA-256 password hash
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for the API contract
- `lib/db/src/schema/` — all DB table definitions (companies, users, jobs, savedJobs, resumes, importLogs)
- `lib/db/src/schema/index.ts` — barrel export for all tables
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `artifacts/api-server/src/routes/` — all Express routes (auth, jobs, companies, users, savedJobs, analytics, admin, resumes)
- `artifacts/api-server/src/middlewares/auth.ts` — requireAuth / optionalAuth middleware
- `artifacts/job-portal/src/pages/` — all frontend pages
- `artifacts/job-portal/src/components/JobCard.tsx` — shared job card component
- `artifacts/job-portal/src/lib/auth.tsx` — AuthContext with login/logout
- `artifacts/job-portal/src/lib/api.ts` — getAuthHeaders() helper

## Architecture decisions

- Contract-first: OpenAPI spec → Orval codegen → React Query hooks used across all pages
- Auth token is `base64(userId)` for simplicity; middleware decodes and looks up user on every request
- `formatJob()` in `companies.ts` is the canonical job serializer — imported by jobs and users routes
- All API routes are mounted under `/api` base path, matching the reverse proxy config
- Dark-first UI (navy/indigo) with Tailwind v4 CSS variables; `next-themes` handles theme provider

## Product

- Home: Hero search, quick filters (skills/locations), job tabs (Today/Featured/Remote/Internships/Freshers), featured companies
- Jobs: Full listings with sidebar filters (category, experience, location), search, sort, pagination
- Job Detail: Full description, skills, salary, Apply Now button, AI Insights section (if available)
- Companies: Featured + all companies, search, click through to company detail with job listings
- Analytics: Real-time charts — top skills (bar), remote % (donut), top locations (bar), top hiring companies
- Dashboard: Personalized stats, matching jobs, application pipeline summary, recent activity
- Tracker: Kanban-style status management for saved/applied/interview/offer/accepted jobs
- Profile: Preferred skills (add/remove), locations, experience level, salary preference, remote toggle
- Auth: Register, Login with JWT-lite token stored in localStorage

## User preferences

_Populate as the user gives feedback._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- `pnpm --filter @workspace/db run push` is dev-only; use migrations for production
- The `formatJob()` helper is exported from `companies.ts` and imported by `jobs.ts` and `users.ts` — do not duplicate it
- Password hash uses SHA-256 + static salt ("djjobs_salt") — upgrade to bcrypt for production
- Routes must handle path params via `Array.isArray(req.params.X)` check for Express 5 compatibility

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
