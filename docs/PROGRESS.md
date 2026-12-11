# Progress

## Phase 1: Bootstrap, auth, membership policies, fleet CRUD

**Date:** 2026-12-11 · **Status:** complete locally, awaiting review. Phase 2 not started.

### Delivered

- **App:** React 19 + Vite 8 + strict TypeScript 7, React Router, TanStack Query, React Hook Form + Zod, Tailwind 4 with shadcn-style Radix components. Routes are lazy-loaded and vendor code is split (largest chunk 81 kB gzip).
- **Auth:** email/password sign-in only. Public sign-up is disabled in `supabase/config.jsonc`, and the minimum password length is 10. A session without an active profile gets a "no active access" notice. Sign-out clears the query cache.
- **Database** (`supabase/migrations/20261211000000_phase1_foundation.sql`):
  - Tables: `profiles` (admin/dispatcher, active), `drivers`, `trucks`, `trailers`, `events`.
  - UUID keys, `created_at`/`updated_at`, and an integer `version` bumped by trigger. Decimal measurements with positive checks. VIN format check. Units are unique ignoring case and surrounding spaces.
  - RLS is on for every table, and every policy checks active membership (`is_active_member()` / `is_admin()`: `SECURITY DEFINER`, `search_path = ''`, qualified names).
  - Anonymous users have no grants. No `DELETE` grant exists (deactivate instead). Updates are limited to listed columns.
  - Equipment writes are admin-only; drivers are writable by both roles. Profile role/status changes are admin-only, and staff cannot change their own role or status.
  - `events` is append-only and written only by triggers. It records the actor, and phone, email and notes are redacted to `[changed]`.
  - Realtime publication covers the fleet tables, filtered by RLS.
- **Fleet UI:** list, search, show inactive, add, edit, deactivate and reactivate drivers, trucks and trailers. The layout is stacked cards below 1024 px and a table above.
  - Optimistic concurrency: an update applies only if `version` still matches. Otherwise the user sees a compare notice and keeps their edits, then chooses to discard them or save over the latest version.
- **Live sync:** a Realtime subscription invalidates fleet queries and refetches on reconnect. Queries also refetch every 30 seconds. The sidebar or mobile header shows Live, Connecting or Offline.
- **Board (Phase 1 placeholder):** date, last sync time, a disabled Add Load button (Phase 2), and active driver cards.
- **Staff page:** lists staff. Admins can switch other users' role and disable or enable them. No invitations are sent; new staff are created in the local Supabase Auth admin.
- **Synthetic seed:** `admin@bcm.test` and `dispatcher@bcm.test` (local password in `supabase/seed.sql`), 4 drivers, 4 trucks and 4 trailers.

### Check results (run after `supabase db reset`, 2026-12-11)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass |
| Lint | `npm run lint` (warnings fail) | Pass, 0 findings |
| Unit/component | `npm test` | Pass, 15/15 tests in 5 files |
| Production build | `npm run build` | Pass |
| Database (pgTAP) | `npm run test:db` | Pass, 18/18 |
| Playwright (Chromium, production build) | `npm run test:e2e` | Pass, 12/12 |

**Roadmap acceptance:**
- **A fifth driver can be added:** pgTAP, plus the e2e flow where the dispatcher adds one.
- **Both users see it:** pgTAP (admin reads it), plus the e2e flow where the admin's open list updates through Realtime without a reload.
- **Anonymous access fails:** pgTAP (anon reads and writes give 42501), e2e (REST read and write give 401, and the UI redirects to sign-in), plus a check that public sign-up is rejected.

Other covered cases:
- **Disabled staff:** they see no rows and cannot insert (pgTAP).
- **Policy and audit rules:** self-promotion, direct audit writes and hard deletes are denied (pgTAP). Audit rows record the actor and exclude contact details (pgTAP).
- **Equipment rights:** dispatchers see equipment read-only and admins can add it (e2e).
- **Stale edits:** a stale edit from a second browser is rejected and the user's edits are kept (e2e).
- **Forms and sign-out:** inline validation, wrong-password message, sign-out removes access (e2e).
- **Layout:** no page-level horizontal scroll at 390, 768 and 1280 px on any route (e2e).

### Not run or not verified

- **Performance not measured:** the "board ready within 2 seconds" and "feedback within 100 ms" targets are unmeasured, so no claim is made.
- **Disabled while signed in:** no e2e flow covers staff disabled during a session. The database denies them, and the UI shows the notice on the next profile load, not instantly.
- **Storage:** Storage policies are not in Phase 1; documents arrive in Phase 4.
- **Browsers:** tests ran in Chromium only, not Firefox or WebKit.
- **Pilot checks deferred to Phase 6:** screen-reader pass, slow-network and reconnect simulation, backup and restore.

### Environment notes

- Toolchain fixes on this machine:
  - Homebrew Node was broken (missing `libsimdjson`) and was repaired with `brew reinstall node`.
  - Docker is provided by Colima (`brew install colima docker`), and the Supabase CLI by `brew install supabase/tap/supabase`.
- Local Supabase starts without Studio, logging, imgproxy, edge runtime and the pooler (`npm run db:start`) to save resources.
- After a reset, Realtime acknowledges subscriptions about a minute before it delivers changes. `e2e/global-setup.ts` waits for a real round-trip first.
- The project folder is not a git repository yet, so nothing is committed.

### Open questions for review

1. Should dispatchers also manage trucks and trailers? Currently only admins can, per SECURITY.md "Admin manages users and equipment settings".
2. How should staff be onboarded? Invitations are deferred: the docs reserve server functions for privileged invitations, and real invitations are out of scope for local work.
