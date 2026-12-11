-- Deterministic SYNTHETIC fixtures for local development only.
-- Local dev password for both staff accounts: BcmLocalDev!2026
-- Never reuse these accounts or this password outside a local Supabase stack.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'admin@bcm.test', extensions.crypt('BcmLocalDev!2026', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'dispatcher@bcm.test', extensions.crypt('BcmLocalDev!2026', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

insert into public.profiles (id, display_name, role) values
  ('11111111-1111-4111-8111-111111111111', 'Alex Admin', 'admin'),
  ('22222222-2222-4222-8222-222222222222', 'Dana Dispatcher', 'dispatcher');

insert into public.drivers (id, name, phone, home_base, availability) values
  ('d0000000-0000-4000-8000-000000000001', 'Marcus Reed', '555-0101', 'Dallas, TX', 'available'),
  ('d0000000-0000-4000-8000-000000000002', 'Lena Ortiz', '555-0102', 'Atlanta, GA', 'on_trip'),
  ('d0000000-0000-4000-8000-000000000003', 'Sam Whitfield', '555-0103', 'Phoenix, AZ', 'available'),
  ('d0000000-0000-4000-8000-000000000004', 'Priya Nair', '555-0104', 'Columbus, OH', 'off_duty');

insert into public.trucks (unit, year, make, model, vin, plate, mpg, tow_limit_lb, gvwr_lb, gcwr_lb) values
  ('T-101', 2022, 'Ram', '5500', '3C7WRNFL0NG000101', 'TX-101A', 9.5, 30000, 19500, 40000),
  ('T-102', 2021, 'Ford', 'F-550', '1FD0W5HT0MED00102', 'GA-102B', 10.0, 26500, 19500, 37000),
  ('T-103', 2023, 'Chevrolet', '5500HD', '1HTKHPVK0PH000103', 'AZ-103C', 9.0, 30000, 19500, 40000),
  ('T-104', 2020, 'Ram', '4500', '3C7WRKFL0LG000104', 'OH-104D', 10.5, 25000, 16500, 35000);

insert into public.trailers (unit, type, enclosed, winch, slots, usable_ft, width_in, empty_lb, gvwr_lb, payload_lb) values
  ('TR-201', 'Wedge 3-car', false, true, 3, 50, 102, 6500, 24000, 17500),
  ('TR-202', 'Wedge 3-car', false, true, 3, 48, 102, 6200, 24000, 17800),
  ('TR-203', 'Gooseneck 2-car', false, true, 2, 40, 102, 5000, 16000, 11000),
  ('TR-204', 'Enclosed 2-car', true, true, 2, 44, 100, 8000, 18000, 10000);
