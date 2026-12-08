-- `current_time` is a PostgreSQL special value (time with time zone), not a
-- safe PL/pgSQL variable name. Use `v_now` for the timestamp comparison.
begin;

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
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  if p_bucket_hash !~ '^[a-f0-9]{64}$'
     or p_limit < 1 or p_limit > 500
     or p_window_seconds < 1 or p_window_seconds > 86400 then
    return false;
  end if;

  delete from public.customer_auth_rate_limits
  where window_started_at < v_now - interval '1 day';

  insert into public.customer_auth_rate_limits as limits
    (bucket_hash, window_started_at, attempt_count)
  values (p_bucket_hash, v_now, 1)
  on conflict (bucket_hash) do update
    set window_started_at = case
          when limits.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
            then v_now else limits.window_started_at end,
        attempt_count = case
          when limits.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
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

notify pgrst, 'reload schema';

;
