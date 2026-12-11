# Access and recovery

Invite-only. Admin manages users and equipment settings. Both roles operate all loads and trips. Drivers have no credentials. Disable public registration. Check active membership on every request including Storage and Realtime. Enable RLS on all exposed tables. Deny anonymous reads and writes, self-promotion, direct audit edits and direct writes bypassing business rules. Use narrowly granted functions with fixed search paths, qualified names and explicit membership checks for privileged writes.

Only publishable client configuration in Vite. Keep privileged keys server-side. Private PDF/JPEG/PNG uploads up to 10 MB with randomized names and short-lived signed access. Validate content server-side before release. Track PIN availability only. Exclude credentials, documents, contact details and PINs from logs. Clear caches on sign-out. Test anonymous, disabled, dispatcher and admin sessions.

Before real use verify HTTPS, access revocation, database and object backups, restore to an isolated environment, retention policy and named recovery owner. Confirm business approval before importing real records.
