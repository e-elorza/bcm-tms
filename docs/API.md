# Client contract

Use authenticated Supabase queries with RLS and security-invoker views for board, load detail, task queue and balances. Use PostgreSQL RPC for atomic mutations. Return id and new version. Generate TypeScript types from the local database.

| RPC | Inputs | Effect |
|---|---|---|
| create_load | header, vehicles[], stops[], request_id | insert aggregate, seed tasks, log event |
| edit_load | id, expected_version, allowed_patch | validate fields and record changes |
| assign_load | load_id, trip_id, expected versions for affected records, ordered stop IDs | lock trips in ID order, validate and update membership |
| dispatch_trip | trip_id, expected_version, review_note | validate capacity and snapshot equipment |
| record_stop | stop_id, vehicle_ids, occurred_at, expected versions | validate transitions and log |
| record_receipt | load_id, amount_cents, timestamp, request_id | lock balance, append once |

Derive actor from session. Roll back entire operation on error. Map duplicate booking to open existing record, stale version to compare and reload, access denied to sign-in or permission notice. Never retry non-idempotent writes blindly.
