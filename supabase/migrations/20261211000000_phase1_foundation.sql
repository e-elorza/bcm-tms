-- Phase 1: staff membership, fleet (drivers, trucks, trailers) and audit events.
-- Invite-only. Every exposed table has RLS. Anonymous access is denied.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('admin', 'dispatcher');
create type public.driver_availability as enum ('available', 'on_trip', 'off_duty', 'unavailable');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 1 and 120),
  role public.staff_role not null default 'dispatcher',
  active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Active membership check used by every policy. SECURITY DEFINER so it can read
-- profiles without recursing through profiles' own RLS.
create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.active
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.active and p.role = 'admin'
  );
$$;

revoke all on function public.is_active_member() from public, anon;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_active_member() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- Bumps updated_at and version on every update.
create or replace function public.touch_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.version := old.version + 1;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Fleet
-- ---------------------------------------------------------------------------
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  phone text check (phone is null or length(phone) <= 40),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  home_base text check (home_base is null or length(home_base) <= 120),
  availability public.driver_availability not null default 'available',
  notes text check (notes is null or length(notes) <= 4000),
  active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trucks (
  id uuid primary key default gen_random_uuid(),
  unit text not null check (length(trim(unit)) between 1 and 40),
  year smallint check (year is null or year between 1980 and 2100),
  make text check (make is null or length(make) <= 60),
  model text check (model is null or length(model) <= 60),
  vin text check (vin is null or vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  plate text check (plate is null or length(plate) <= 20),
  mpg numeric(5, 2) check (mpg is null or mpg > 0),
  tow_limit_lb numeric(9, 1) check (tow_limit_lb is null or tow_limit_lb > 0),
  gvwr_lb numeric(9, 1) check (gvwr_lb is null or gvwr_lb > 0),
  gcwr_lb numeric(9, 1) check (gcwr_lb is null or gcwr_lb > 0),
  active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index trucks_unit_key on public.trucks (upper(trim(unit)));
create index trucks_vin_idx on public.trucks (vin);

create table public.trailers (
  id uuid primary key default gen_random_uuid(),
  unit text not null check (length(trim(unit)) between 1 and 40),
  type text check (type is null or length(type) <= 60),
  enclosed boolean not null default false,
  winch boolean not null default false,
  slots smallint check (slots is null or slots > 0),
  usable_ft numeric(6, 2) check (usable_ft is null or usable_ft > 0),
  width_in numeric(6, 2) check (width_in is null or width_in > 0),
  empty_lb numeric(9, 1) check (empty_lb is null or empty_lb > 0),
  gvwr_lb numeric(9, 1) check (gvwr_lb is null or gvwr_lb > 0),
  payload_lb numeric(9, 1) check (payload_lb is null or payload_lb > 0),
  active boolean not null default true,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index trailers_unit_key on public.trailers (upper(trim(unit)));

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_row();
create trigger drivers_touch before update on public.drivers for each row execute function public.touch_row();
create trigger trucks_touch before update on public.trucks for each row execute function public.touch_row();
create trigger trailers_touch before update on public.trailers for each row execute function public.touch_row();

-- ---------------------------------------------------------------------------
-- Audit events (append-only, written only by triggers)
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete restrict,
  entity text not null,
  entity_id uuid not null,
  action text not null check (action in ('insert', 'update')),
  safe_diff jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index events_entity_idx on public.events (entity_id, occurred_at);

-- Contact details and free-text notes never enter the log.
create or replace function public.log_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  redacted text[] := array['phone', 'email', 'notes', 'version', 'updated_at', 'created_at'];
  diff jsonb := '{}'::jsonb;
  k text;
  new_j jsonb := to_jsonb(new);
  old_j jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
begin
  for k in select jsonb_object_keys(new_j) loop
    if k = any (redacted) then
      if tg_op = 'UPDATE' and new_j -> k is distinct from old_j -> k then
        diff := diff || jsonb_build_object(k, '[changed]');
      end if;
    elsif tg_op = 'INSERT' or new_j -> k is distinct from old_j -> k then
      diff := diff || jsonb_build_object(k, new_j -> k);
    end if;
  end loop;

  if tg_op = 'UPDATE' and diff = '{}'::jsonb then
    return new;
  end if;

  insert into public.events (actor_id, entity, entity_id, action, safe_diff)
  values (
    (select p.id from public.profiles p where p.id = (select auth.uid())),
    tg_table_name, new.id, lower(tg_op), diff
  );
  return new;
end;
$$;
revoke all on function public.log_event() from public, anon, authenticated;

create trigger profiles_log after insert or update on public.profiles for each row execute function public.log_event();
create trigger drivers_log after insert or update on public.drivers for each row execute function public.log_event();
create trigger trucks_log after insert or update on public.trucks for each row execute function public.log_event();
create trigger trailers_log after insert or update on public.trailers for each row execute function public.log_event();

-- ---------------------------------------------------------------------------
-- Profile guard: no self-promotion, no self-disable, only admins edit others.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id <> old.id then
    raise exception 'profile id is immutable' using errcode = '42501';
  end if;
  if (new.role <> old.role or new.active <> old.active) and old.id = (select auth.uid()) then
    raise exception 'staff cannot change their own role or status' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.trucks enable row level security;
alter table public.trailers enable row level security;
alter table public.events enable row level security;

revoke all on public.profiles, public.drivers, public.trucks, public.trailers, public.events from anon;
revoke all on public.profiles, public.drivers, public.trucks, public.trailers, public.events from authenticated;

-- No deletes anywhere: people and equipment are deactivated instead.
grant select on public.profiles to authenticated;
grant update (display_name, role, active) on public.profiles to authenticated;
grant select, insert on public.drivers, public.trucks, public.trailers to authenticated;
grant update (name, phone, email, home_base, availability, notes, active) on public.drivers to authenticated;
grant update (unit, year, make, model, vin, plate, mpg, tow_limit_lb, gvwr_lb, gcwr_lb, active) on public.trucks to authenticated;
grant update (unit, type, enclosed, winch, slots, usable_ft, width_in, empty_lb, gvwr_lb, payload_lb, active) on public.trailers to authenticated;
grant select on public.events to authenticated;

create policy profiles_select on public.profiles for select to authenticated
  using ((select public.is_active_member()));
create policy profiles_update on public.profiles for update to authenticated
  using ((select public.is_admin()) or id = (select auth.uid()) and (select public.is_active_member()))
  with check ((select public.is_admin()) or id = (select auth.uid()) and (select public.is_active_member()));

-- Both roles operate drivers.
create policy drivers_select on public.drivers for select to authenticated
  using ((select public.is_active_member()));
create policy drivers_insert on public.drivers for insert to authenticated
  with check ((select public.is_active_member()));
create policy drivers_update on public.drivers for update to authenticated
  using ((select public.is_active_member()))
  with check ((select public.is_active_member()));

-- Equipment settings: everyone reads, admins write.
create policy trucks_select on public.trucks for select to authenticated
  using ((select public.is_active_member()));
create policy trucks_insert on public.trucks for insert to authenticated
  with check ((select public.is_admin()));
create policy trucks_update on public.trucks for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy trailers_select on public.trailers for select to authenticated
  using ((select public.is_active_member()));
create policy trailers_insert on public.trailers for insert to authenticated
  with check ((select public.is_admin()));
create policy trailers_update on public.trailers for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy events_select on public.events for select to authenticated
  using ((select public.is_active_member()));

-- Realtime: RLS above also filters postgres_changes payloads.
alter publication supabase_realtime add table public.drivers, public.trucks, public.trailers;
