# Architecture

Use React + Vite + TypeScript, React Router, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form and Zod. This private dashboard needs no public indexing. Ship static assets with SPA fallback. Use Supabase for PostgreSQL, Auth, private Storage and Realtime. No independent API server in the pilot.

Organize src/features by board, fleet, loads, trips, tasks and payments. Keep shared UI, generated DB types and authenticated client in src/lib or src/components. Version SQL in supabase/migrations and deterministic fixtures in supabase/seed.sql. Regenerate database types after migrations.

Fetch a compact board projection with one row per driver and separate unassigned loads. Index active trips and upcoming stops. Fetch history and attachments on demand. Paginate loads by updated_at and id. Subscribe to authorized change events and invalidate affected query keys. On reconnect refetch. Fall back to 30-second refresh while disconnected and show last sync. Preserve unsaved edits on refresh. Reserve server functions for privileged invitations and future secret-bearing integrations.
