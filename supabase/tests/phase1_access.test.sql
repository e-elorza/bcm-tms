begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- A disabled staff member for negative tests (rolled back at the end).
insert into auth.users (id, aud, role, email) values
  ('33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'former@bcm.test');
insert into public.profiles (id, display_name, role, active)
  values ('33333333-3333-4333-8333-333333333333', 'Former Staff', 'dispatcher', false);

-- RLS on every exposed table
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'every public table has RLS enabled');

-- Anonymous
set local role anon;
select throws_ok($$ select count(*) from public.drivers $$, '42501', null, 'anon cannot read drivers');
select throws_ok($$ insert into public.drivers (name) values ('Anon') $$, '42501', null, 'anon cannot insert drivers');
select throws_ok($$ select count(*) from public.events $$, '42501', null, 'anon cannot read events');
reset role;

-- Disabled staff
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
select is((select count(*)::int from public.drivers), 0, 'disabled staff see no drivers');
select throws_ok($$ insert into public.drivers (name) values ('Ghost') $$, '42501', null, 'disabled staff cannot add drivers');
reset role;

-- Dispatcher
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
select is((select count(*)::int from public.drivers where id::text like 'd0000000-0000-4000-8000-00000000000%'), 4, 'dispatcher sees the four seeded drivers');
select lives_ok($$ insert into public.drivers (id, name, home_base) values ('d0000000-0000-4000-8000-000000000005', 'Fifth Driver', 'Denver, CO') $$,
  'dispatcher can add a fifth driver');
select throws_ok($$ insert into public.trucks (unit) values ('T-999') $$, '42501', null, 'dispatcher cannot add trucks');
select is((select count(*)::int from public.trucks where unit = 'T-101'), 1, 'dispatcher can read trucks');
select throws_ok($$ update public.profiles set role = 'admin' where id = '22222222-2222-4222-8222-222222222222' $$,
  '42501', null, 'dispatcher cannot self-promote');
select throws_ok($$ insert into public.events (entity, entity_id, action) values ('x', gen_random_uuid(), 'insert') $$,
  '42501', null, 'direct audit writes are denied');
select throws_ok($$ delete from public.drivers where id = 'd0000000-0000-4000-8000-000000000005' $$,
  '42501', null, 'hard deletes are denied');
select ok(
  (select safe_diff ? 'name' and not safe_diff ? 'phone' from public.events
   where entity_id = 'd0000000-0000-4000-8000-000000000005' and action = 'insert'
     and actor_id = '22222222-2222-4222-8222-222222222222'),
  'insert is audited with actor and without contact details');
reset role;

-- Admin sees the dispatcher's new driver and can manage equipment
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
select is((select count(*)::int from public.drivers where id = 'd0000000-0000-4000-8000-000000000005'), 1, 'admin sees the fifth driver');
select lives_ok($$ insert into public.trailers (unit, slots) values ('TR-PGTAP', 2) $$, 'admin can add trailers');
select throws_ok($$ insert into public.trailers (unit, slots) values (' tr-pgtap ', 2) $$, '23505', null,
  'trailer units are unique ignoring case and spaces');
select lives_ok($$ update public.profiles set active = false where id = '22222222-2222-4222-8222-222222222222' $$,
  'admin can disable a dispatcher');
reset role;

select * from finish();
rollback;
