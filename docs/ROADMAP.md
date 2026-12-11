# Implementation prompts

Run one phase per session using the README prompt. Keep a working vertical slice after every phase.

1. Bootstrap React, Supabase local, auth, membership policies and fleet CRUD. Seed two synthetic staff accounts and four drivers. Verify a fifth driver can be added, both users see it and anonymous access fails.
2. Build Quick Add, search, details and unassigned queue. Test multiple vehicles, leading-zero ZIPs and same ID across two platforms. Concurrent duplicate submissions on one platform must yield one load.
3. Implement trips, ordered stops, shared board and live updates. Test a two-slot trailer carrying A and B, dropping A then collecting C. Peak is two. Collecting C first must flag three. Test double booking and stale edit rejection in two browsers.
4. Add tasks, confirmation templates, notes, private documents, location observations, calendar and handoff history. Verify signed access expires, disabled staff lose access to new links and overdue tasks respect local dates.
5. Add receipts and reports. Two loads worth $800 and $400 over 500 loaded and 100 empty miles yield $2.00 RPM. A $300 receipt leaves $900 outstanding. Replaying that receipt changes nothing.
6. Run pilot checks at 390, 768 and 1280px, simulate reconnect and slow network, test restore and audit access. Document results, unresolved risks and deployment steps. Leave publication to a separately authorized step.
