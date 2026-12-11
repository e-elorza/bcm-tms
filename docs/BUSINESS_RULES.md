# Operations

Unassigned and Assigned follow trip membership before pickup. Show Partially Picked Up if only some have been collected. Show In Transit once all are collected and any remain aboard. Show Partially Delivered when some have arrived. Delivered requires every vehicle delivered. Cancellation before first pickup only. Preserve history. Never deliver before pickup or silently reassign a loaded vehicle.

Use IANA zones for each stop and store absolute windows in UTC. Keep date-only appointments as local dates. Require clarification for ambiguous or nonexistent daylight-saving times. Overdue means incomplete past the local deadline or end of the local day for date-only stops.

At each stop unload first, then load. Reject invalid order. Sum vehicle weights, lengths and count aboard on each outgoing leg. Compare with configured limits. Show unknown when data is missing and flag any known excess. Block dispatch on known excess and require documented review of unknowns. These estimates cannot certify fit, axle loads, clearance or safe hauling. Snapshot equipment at dispatch.

Count each noncancelled load rate once. Gross RPM = sum(rate_cents) / 100 / (loaded_miles + deadhead_miles). Show unavailable for unknown or zero total distance. Separate booked, invoiced, collected and outstanding. Paid requires full receipt. Flag overdue balances after due_at. Reject duplicate receipts and overpayment in pilot.
