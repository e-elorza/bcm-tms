# BCM HAULING LLC | Dispatch workspace

Internal transportation management system for BCM Hauling dispatchers. Specs live in [docs/](docs/PRD.md); progress and test results in [docs/PROGRESS.md](docs/PROGRESS.md).

> Original brief prompt: Read CLAUDE.md and docs/*.md. Implement phase N from docs/ROADMAP.md locally. Preserve these specs. Use synthetic data only. Run the acceptance checks, document setup and report what passed, what failed and what remains. Stop before the next phase. Keep production credentials and real dispatch sheets outside this folder.

**Status:** Phase 1 (bootstrap, auth, membership policies, fleet CRUD) is complete and awaiting review.

## Runtime versions (recorded 2026-12-11)

| Tool | Version |
|---|---|
| Node.js | 26.15.0 (Homebrew; `engines` requires ≥ 22) |
| npm | 11.21.3 (lockfile committed: `package-lock.json`) |
| Supabase CLI | 3.6.0 |
| Docker | 29.10.2 via Colima 0.10.3 |
| PostgreSQL (local Supabase) | 17.12 |
| React / Vite / TypeScript | 19.3 / 8.4 / 7.0 |
| Vitest / Playwright | 5.1 / 1.66 (Chromium) |

Main libraries: React Router 8, TanStack Query 5, React Hook Form 7, Zod 4, Tailwind CSS 4, shadcn-style components on Radix UI, supabase-js 2.

## Run locally

Prerequisites: Node ≥ 22, Docker (Colima or Docker Desktop) and the Supabase CLI.

```bash
colima start --cpu 4 --memory 6
```

```bash
npm ci
```

```bash
npm run db:start
```

```bash
cp .env.example .env.local
```

Fill `.env.local` with the API URL and **publishable** key printed by `supabase status`. Never put the secret or service-role key in a `VITE_` variable.

```bash
npm run dev
```

Open http://localhost:5173 and sign in with a synthetic account:

| Email | Role |
|---|---|
| admin@bcm.test | Admin (manages staff and equipment) |
| dispatcher@bcm.test | Dispatcher |

Local-only password for both: `BcmLocalDev!2026` (defined in `supabase/seed.sql`; never reuse it outside the local stack).

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server on :5173 |
| `npm run typecheck` | Strict TypeScript (`tsc -b`) for app, config and e2e |
| `npm run lint` | oxlint with React, a11y, import and Vitest rules, warnings fail |
| `npm test` | Vitest unit and component tests |
| `npm run build` | Production build into `dist/` (static SPA; serve with index.html fallback) |
| `npm run preview` | Serve the production build on :4173 |
| `npm run db:start` | Start local Supabase (Postgres, Auth, REST, Realtime, Storage) |
| `npm run db:reset` | Re-apply migrations and `supabase/seed.sql` |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` after a migration |
| `npm run test:db` | pgTAP access-policy tests (`supabase/tests`) |
| `npm run test:e2e` | Playwright flows against the production build and local Supabase |
| `npm run check` | All of the above in order |

After `npm run db:reset`, Realtime can take up to a minute to deliver changes. The Playwright global setup (`e2e/global-setup.ts`) waits for a real change to round-trip before the flows run.

## Layout

```
src/
  app/            app shell and navigation
  components/ui/  shared accessible UI (button, fields, sheet, status badge)
  features/       auth, board, fleet (+ loads, trips, tasks, payments in later phases)
  lib/            Supabase client, generated DB types, env and error mapping
supabase/
  migrations/     the single migration history
  seed.sql        deterministic synthetic fixtures
  tests/          pgTAP database tests
e2e/              Playwright flows
```
