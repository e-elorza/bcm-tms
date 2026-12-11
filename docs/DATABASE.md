# Relational model

UUID primary keys, created_at and updated_at timestamptz, integer version for mutable aggregates. References below are foreign keys. Restrict deletion of referenced history. Use inactive or archived flags for equipment and people.

| Table | Fields and constraints |
|---|---|
| profiles | id references auth.users, display_name, role admin/dispatcher, active |
| drivers | name, phone, email, home_base, availability, notes |
| observations | driver_id, city, state, observed_at, source, author_id |
| trucks | unique unit, year, make, model, VIN, plate, mpg, tow_limit_lb, gvwr_lb, gcwr_lb, active |
| trailers | unique unit, type, enclosed, winch, slots, usable_ft, width_in, empty_lb, gvwr_lb, payload_lb, active |
| trips | driver_id, truck_id, trailer_id, status, starts_at, ends_at, equipment_snapshot jsonb, loaded_miles, deadhead_miles |
| platforms, brokers | unique platform name, broker name and contact in separate tables |
| loads | platform_id, external_id, broker_id, nullable trip_id, rate_cents, terms, invoice_at, due_at, cancelled_at, instructions |
| stops | load_id, kind, address, city, state, zip text, contact, local_date, zone, window_start, window_end, confirmed_at |
| trip_stops | trip_id, stop_id unique, position unique within trip |
| vehicles | load_id, year, make, model, VIN, operable, weight_lb, length_ft, pickup_stop_id, delivery_stop_id, picked_at, delivered_at |
| tasks | load_id, optional stop_id, title, owner_id, due_at, state, reason |
| notes, documents | each has load_id and author_id, plus body for notes or unique object_key, mime, bytes for files |
| receipts | load_id, amount_cents, received_at, reference, unique request_id |
| events | actor_id, entity, entity_id, action, safe_diff jsonb, occurred_at |

Unique index on platform_id and upper(trim(external_id)). Index VIN, ZIP, trip_id, tasks(state,due_at), events(entity_id,occurred_at). Enforce matching load and stop kind for vehicle endpoints and trip membership of ordered stops. Use exclusion constraints over half-open active time ranges per driver, truck and trailer. Validate positive dimensions and nonnegative distances and rates. Use decimal measurements and integer cents.
