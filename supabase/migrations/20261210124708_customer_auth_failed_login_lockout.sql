-- Lock a username after five failed password attempts within a 15-minute window.
-- The Edge Function stores HMACs, never usernames or passwords, in this table.
begin;

create table if not exists public.customer_auth_login_failures (
  username_hash text primary key check (username_hash ~ '^[a-f0-9]{64}$'),
  failure_window_started_at timestamptz not null,
  failure_count smallint not null default 0 check (failure_count between 0 and 5),
  locked_until timestamptz,
  updated_at timestamptz not null default pg_catalog.now(),
  constraint customer_auth_login_lockout_count_check
    check (locked_until is null or failure_count = 5)
);

alter table public.customer_auth_login_failures enable row level security;
alter table public.customer_auth_login_failures force row level security;
revoke all on public.customer_auth_login_failures from public, anon, authenticated;
grant select, insert, update, delete on public.customer_auth_login_failures to service_role;

create or replace function public.customer_auth_login_is_locked(p_username_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if p_username_hash is null or p_username_hash !~ '^[a-f0-9]{64}$' then
    return true;
  end if;

  return exists (
    select 1
    from public.customer_auth_login_failures
    where username_hash = p_username_hash
      and locked_until > pg_catalog.clock_timestamp()
  );
end
$function$;

create or replace function public.record_customer_auth_login_failure(p_username_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_locked_until timestamptz;
begin
  if p_username_hash is null or p_username_hash !~ '^[a-f0-9]{64}$' then
    return true;
  end if;

  delete from public.customer_auth_login_failures
  where updated_at < v_now - interval '30 days'
    and (locked_until is null or locked_until <= v_now);

  insert into public.customer_auth_login_failures as failures
    (username_hash, failure_window_started_at, failure_count, locked_until, updated_at)
  values (p_username_hash, v_now, 1, null, v_now)
  on conflict (username_hash) do update
    set failure_window_started_at = case
          when failures.failure_window_started_at <= v_now - interval '15 minutes'
            then v_now else failures.failure_window_started_at end,
        failure_count = case
          when failures.failure_window_started_at <= v_now - interval '15 minutes'
            then 1 else least(failures.failure_count + 1, 5) end,
        locked_until = case
          when failures.locked_until > v_now then failures.locked_until
          when failures.failure_window_started_at <= v_now - interval '15 minutes' then null
          when failures.failure_count + 1 >= 5 then v_now + interval '15 minutes'
          else null end,
        updated_at = v_now
  returning locked_until into v_locked_until;

  return v_locked_until > v_now;
end
$function$;

create or replace function public.clear_customer_auth_login_failures(p_username_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if p_username_hash is null or p_username_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  delete from public.customer_auth_login_failures
  where username_hash = p_username_hash;
  return true;
end
$function$;

revoke all on function public.customer_auth_login_is_locked(text) from public, anon, authenticated;
revoke all on function public.record_customer_auth_login_failure(text) from public, anon, authenticated;
revoke all on function public.clear_customer_auth_login_failures(text) from public, anon, authenticated;
grant execute on function public.customer_auth_login_is_locked(text) to service_role;
grant execute on function public.record_customer_auth_login_failure(text) to service_role;
grant execute on function public.clear_customer_auth_login_failures(text) to service_role;

commit;

notify pgrst, 'reload schema';
