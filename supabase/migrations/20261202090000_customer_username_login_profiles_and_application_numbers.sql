-- Customer usernames are resolved server-side to private Supabase Auth identities.
-- The application number is a tracking label only; RLS still keys access to auth.uid().

begin;

create table if not exists public.customer_login_handles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  auth_email text not null unique,
  created_at timestamptz not null default pg_catalog.now()
);

alter table public.customer_login_handles enable row level security;
alter table public.customer_login_handles force row level security;
revoke all on public.customer_login_handles from public, anon, authenticated;
grant select, insert, update, delete on public.customer_login_handles to service_role;

-- Keep current customer accounts and their application history usable. Give any
-- pre-existing customer a username derived from the email local part; duplicates
-- receive a deterministic numeric suffix. The table remains server-only.
do $migration$
declare
  existing_user record;
  base_name text;
  candidate text;
  suffix integer;
begin
  for existing_user in
    select id, lower(email) as auth_email
    from auth.users
    where email is not null
      and not exists (
        select 1 from private.punjab_csc_owners owner_entry
        where owner_entry.user_id = auth.users.id
      )
      and not exists (
        select 1 from public.customer_login_handles h where h.user_id = auth.users.id
      )
    order by created_at, id
  loop
    base_name := pg_catalog.btrim(pg_catalog.regexp_replace(
      pg_catalog.lower(pg_catalog.split_part(existing_user.auth_email, '@', 1)),
      '[^a-z0-9_]+', '_', 'g'
    ), '_');
    if pg_catalog.char_length(base_name) < 3 then
      base_name := 'user_' || pg_catalog.substr(pg_catalog.replace(existing_user.id::text, '-', ''), 1, 8);
    end if;
    candidate := pg_catalog.left(base_name, 24);
    suffix := 2;
    while exists (select 1 from public.customer_login_handles h where h.username = candidate) loop
      candidate := pg_catalog.left(base_name, 24 - pg_catalog.char_length(suffix::text) - 1) || '_' || suffix::text;
      suffix := suffix + 1;
    end loop;
    insert into public.customer_login_handles (user_id, username, auth_email)
    values (existing_user.id, candidate, existing_user.auth_email);
  end loop;
end
$migration$;

-- Re-enable only the profile columns customers need. RLS still limits profile
-- rows to the signed-in customer; the existing owner policy still requires AAL2.
revoke all on public.customer_profiles from anon, authenticated;
grant select (user_id, full_name, mobile, created_at, updated_at)
  on public.customer_profiles to authenticated;
grant insert (user_id, full_name, mobile)
  on public.customer_profiles to authenticated;
grant update (full_name, mobile)
  on public.customer_profiles to authenticated;

drop policy if exists "customer creates own profile" on public.customer_profiles;
create policy "customer creates own profile"
  on public.customer_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "customer updates own profile" on public.customer_profiles;
create policy "customer updates own profile"
  on public.customer_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.touch_customer_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end
$function$;

drop trigger if exists customer_profiles_touch_updated_at on public.customer_profiles;
create trigger customer_profiles_touch_updated_at
  before update on public.customer_profiles
  for each row execute function public.touch_customer_profile_updated_at();

alter table public.customer_applications
  add column if not exists application_number text;

update public.customer_applications
set application_number = 'PSC-' || pg_catalog.upper(pg_catalog.replace(id::text, '-', ''))
where application_number is null;

alter table public.customer_applications
  alter column application_number set not null;

create unique index if not exists customer_applications_application_number_uidx
  on public.customer_applications (application_number);

create or replace function public.assign_customer_application_number()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.application_number := 'PSC-' || pg_catalog.upper(pg_catalog.replace(new.id::text, '-', ''));
  return new;
end
$function$;

drop trigger if exists customer_applications_assign_application_number on public.customer_applications;
create trigger customer_applications_assign_application_number
  before insert on public.customer_applications
  for each row execute function public.assign_customer_application_number();

-- A small server-only fixed-window limiter for the public username login edge function.
create table if not exists public.customer_auth_rate_limits (
  bucket_hash text primary key check (bucket_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  attempt_count integer not null check (attempt_count > 0)
);
alter table public.customer_auth_rate_limits enable row level security;
alter table public.customer_auth_rate_limits force row level security;
create index if not exists customer_auth_rate_limits_window_idx
  on public.customer_auth_rate_limits (window_started_at);
revoke all on public.customer_auth_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.customer_auth_rate_limits to service_role;

create or replace function public.consume_customer_auth_rate_limit(
  p_bucket_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  attempts integer;
  current_time timestamptz := pg_catalog.clock_timestamp();
begin
  if p_bucket_hash !~ '^[a-f0-9]{64}$'
     or p_limit < 1 or p_limit > 500
     or p_window_seconds < 1 or p_window_seconds > 86400 then
    return false;
  end if;
  delete from public.customer_auth_rate_limits
  where window_started_at < current_time - interval '1 day';
  insert into public.customer_auth_rate_limits as limits
    (bucket_hash, window_started_at, attempt_count)
  values (p_bucket_hash, current_time, 1)
  on conflict (bucket_hash) do update
    set window_started_at = case
          when limits.window_started_at <= current_time - pg_catalog.make_interval(secs => p_window_seconds)
            then current_time else limits.window_started_at end,
        attempt_count = case
          when limits.window_started_at <= current_time - pg_catalog.make_interval(secs => p_window_seconds)
            then 1 else limits.attempt_count + 1 end
  returning attempt_count into attempts;
  return attempts <= p_limit;
end
$function$;

revoke all on function public.consume_customer_auth_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_customer_auth_rate_limit(text, integer, integer)
  to service_role;

commit;
