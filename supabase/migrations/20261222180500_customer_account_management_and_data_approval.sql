begin;

create table if not exists public.customer_account_controls (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_active boolean not null default true,
  owner_note text not null default '' check (char_length(owner_note) <= 500),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.customer_account_controls enable row level security;
alter table public.customer_account_controls force row level security;
revoke all on public.customer_account_controls from public, anon, authenticated;

create table if not exists public.customer_data_access_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  request_type text not null check (request_type in ('export', 'import_profile')),
  payload jsonb not null default '{}'::jsonb check (
    jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 32768
  ),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'consumed')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text check (review_note is null or char_length(review_note) <= 500),
  fulfilled_at timestamptz,
  check ((status = 'pending' and reviewed_at is null and reviewed_by is null)
    or (status <> 'pending' and reviewed_at is not null and reviewed_by is not null)),
  check ((request_type = 'export' and payload = '{}'::jsonb)
    or (request_type = 'import_profile' and jsonb_typeof(payload -> 'profile') = 'object'))
);
create index if not exists customer_data_access_requests_owner_queue_idx
  on public.customer_data_access_requests (status, requested_at desc);
create index if not exists customer_data_access_requests_customer_idx
  on public.customer_data_access_requests (customer_id, requested_at desc);
create unique index if not exists customer_data_access_requests_one_open_type_idx
  on public.customer_data_access_requests (customer_id, request_type)
  where status = 'pending';
alter table public.customer_data_access_requests enable row level security;
alter table public.customer_data_access_requests force row level security;
revoke all on public.customer_data_access_requests from public, anon, authenticated;
grant select (id, customer_id, request_type, payload, status, requested_at, reviewed_at, reviewed_by, review_note, fulfilled_at)
  on public.customer_data_access_requests to authenticated;
grant insert (customer_id, request_type, payload)
  on public.customer_data_access_requests to authenticated;
create policy "customers read own data access requests"
  on public.customer_data_access_requests for select to authenticated
  using (customer_id = (select auth.uid()));
create policy "owner reads data access requests with aal2"
  on public.customer_data_access_requests for select to authenticated
  using ((select private.is_punjab_csc_owner()));
create policy "customers request own data access"
  on public.customer_data_access_requests for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and not (select private.is_punjab_csc_owner())
    and ((request_type = 'export' and payload = '{}'::jsonb)
      or (request_type = 'import_profile' and jsonb_typeof(payload -> 'profile') = 'object'))
  );

create or replace function private.customer_has_verified_totp(p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from auth.mfa_factors factor
    where factor.user_id = p_user_id and factor.factor_type = 'totp' and factor.status = 'verified'
  )
$function$;
revoke all on function private.customer_has_verified_totp(uuid) from public, anon, authenticated;

create or replace function private.customer_account_data_access_allowed()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select (select private.is_punjab_csc_owner())
    or (
      (select auth.uid()) is not null
      and exists (select 1 from public.customer_login_handles handle where handle.user_id = (select auth.uid()))
      and not exists (
        select 1 from public.customer_account_controls control
        where control.user_id = (select auth.uid()) and not control.is_active
      )
      and (
        not (select private.customer_has_verified_totp((select auth.uid())))
        or coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      )
    )
$function$;
revoke all on function private.customer_account_data_access_allowed() from public, anon, authenticated;
grant execute on function private.customer_account_data_access_allowed() to authenticated;

do $migration$
declare
  table_name text;
begin
  foreach table_name in array array[
    'customer_profiles','customer_applications','customer_documents',
    'customer_change_requests','customer_reviews','customer_data_access_requests'
  ] loop
    execute format('drop policy if exists %I on public.%I',
      'active account and enrolled customer MFA required', table_name);
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated using ((select private.customer_account_data_access_allowed())) with check ((select private.customer_account_data_access_allowed()))',
      'active account and enrolled customer MFA required', table_name
    );
  end loop;
end
$migration$;

create policy "active account and enrolled customer MFA required"
  on storage.objects as restrictive for all to authenticated
  using ((select private.customer_account_data_access_allowed()))
  with check ((select private.customer_account_data_access_allowed()));

create or replace function private.valid_customer_profile_import(p_user_id uuid, p_profile jsonb)
returns boolean language plpgsql stable set search_path = ''
as $function$
declare
  mobile_value text;
  full_name_value text;
  birth_value date;
  latitude_value numeric;
  longitude_value numeric;
  gps_consent_value boolean;
  photo_path text;
begin
  if p_user_id is null or jsonb_typeof(p_profile) <> 'object'
     or (p_profile - array[
       'user_id','full_name','mobile','created_at','updated_at','profile_photo_path',
       'date_of_birth','hobby','village','district','tehsil','state',
       'gps_latitude','gps_longitude','gps_location_consented','family_members'
     ]) <> '{}'::jsonb then
    return false;
  end if;
  if p_profile ? 'user_id' and nullif(p_profile ->> 'user_id', '') is distinct from p_user_id::text then return false; end if;
  full_name_value := btrim(coalesce(p_profile ->> 'full_name', ''));
  mobile_value := regexp_replace(coalesce(p_profile ->> 'mobile', ''), '[^0-9]', '', 'g');
  if char_length(full_name_value) < 2 or char_length(full_name_value) > 120 or mobile_value !~ '^[6-9][0-9]{9}$' then return false; end if;
  if char_length(coalesce(p_profile ->> 'hobby', '')) > 160
     or char_length(coalesce(p_profile ->> 'village', '')) > 100
     or char_length(coalesce(p_profile ->> 'district', '')) > 100
     or char_length(coalesce(p_profile ->> 'tehsil', '')) > 100
     or char_length(coalesce(p_profile ->> 'state', '')) > 80 then return false; end if;
  if nullif(p_profile ->> 'date_of_birth', '') is not null then
    birth_value := (p_profile ->> 'date_of_birth')::date;
    if birth_value < date '1900-01-01' or birth_value > current_date then return false; end if;
  end if;
  photo_path := nullif(p_profile ->> 'profile_photo_path', '');
  if photo_path is not null and photo_path !~ ('^' || p_user_id::text || '/profile/[0-9a-f-]{36}[.](jpg|png|webp)$') then return false; end if;
  if p_profile ? 'family_members' and not private.valid_customer_family_members(p_profile -> 'family_members') then return false; end if;
  if p_profile ? 'gps_latitude' and jsonb_typeof(p_profile -> 'gps_latitude') not in ('number','null') then return false; end if;
  if p_profile ? 'gps_longitude' and jsonb_typeof(p_profile -> 'gps_longitude') not in ('number','null') then return false; end if;
  latitude_value := nullif(p_profile ->> 'gps_latitude', '')::numeric;
  longitude_value := nullif(p_profile ->> 'gps_longitude', '')::numeric;
  if (latitude_value is null) <> (longitude_value is null)
     or (latitude_value is not null and (latitude_value < -90 or latitude_value > 90 or longitude_value < -180 or longitude_value > 180)) then return false; end if;
  gps_consent_value := coalesce((p_profile ->> 'gps_location_consented')::boolean, false);
  if latitude_value is not null and not gps_consent_value then return false; end if;
  return true;
exception when others then return false;
end
$function$;
revoke all on function private.valid_customer_profile_import(uuid, jsonb) from public, anon, authenticated;

create or replace function public.owner_customer_directory()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare result jsonb;
begin
  if not (select private.is_punjab_csc_owner()) then raise exception 'Owner dashboard requires Google Authenticator verification.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', handle.user_id,
    'username', handle.username,
    'joined_at', handle.created_at,
    'last_sign_in_at', auth_user.last_sign_in_at,
    'is_active', coalesce(control.is_active, true),
    'owner_note', coalesce(control.owner_note, ''),
    'full_name', profile.full_name,
    'mobile', profile.mobile,
    'date_of_birth', profile.date_of_birth,
    'hobby', profile.hobby,
    'village', profile.village,
    'district', profile.district,
    'tehsil', profile.tehsil,
    'state', profile.state,
    'gps_location_consented', coalesce(profile.gps_location_consented, false),
    'gps_latitude', case when profile.gps_location_consented then profile.gps_latitude else null end,
    'gps_longitude', case when profile.gps_location_consented then profile.gps_longitude else null end,
    'family_members', coalesce(profile.family_members, '[]'::jsonb),
    'application_count', (select count(*) from public.customer_applications app where app.owner_id = handle.user_id)
  ) order by handle.created_at desc), '[]'::jsonb)
  into result
  from public.customer_login_handles handle
  join auth.users auth_user on auth_user.id = handle.user_id
  left join public.customer_profiles profile on profile.user_id = handle.user_id
  left join public.customer_account_controls control on control.user_id = handle.user_id;
  return result;
end
$function$;
revoke all on function public.owner_customer_directory() from public, anon;
grant execute on function public.owner_customer_directory() to authenticated;

create or replace function public.owner_set_customer_account_active(p_customer_id uuid, p_active boolean, p_note text default '')
returns jsonb language plpgsql security definer set search_path = ''
as $function$
begin
  if not (select private.is_punjab_csc_owner()) then raise exception 'Owner dashboard requires Google Authenticator verification.'; end if;
  if p_customer_id is null or p_customer_id = (select auth.uid()) or p_active is null
     or not exists (select 1 from public.customer_login_handles where user_id = p_customer_id) then raise exception 'Customer account was not found.'; end if;
  insert into public.customer_account_controls (user_id, is_active, owner_note, updated_at, updated_by)
  values (p_customer_id, p_active, left(coalesce(p_note, ''), 500), now(), (select auth.uid()))
  on conflict (user_id) do update set is_active = excluded.is_active, owner_note = excluded.owner_note,
    updated_at = excluded.updated_at, updated_by = excluded.updated_by;
  return jsonb_build_object('user_id', p_customer_id, 'is_active', p_active);
end
$function$;
revoke all on function public.owner_set_customer_account_active(uuid, boolean, text) from public, anon;
grant execute on function public.owner_set_customer_account_active(uuid, boolean, text) to authenticated;

create or replace function public.review_customer_data_access_request(p_request_id uuid, p_approve boolean, p_reason text default '')
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare request_row public.customer_data_access_requests%rowtype;
begin
  if not (select private.is_punjab_csc_owner()) then raise exception 'Owner dashboard requires Google Authenticator verification.'; end if;
  select * into request_row from public.customer_data_access_requests where id = p_request_id and status = 'pending' for update;
  if not found then raise exception 'This request is no longer waiting for review.'; end if;
  if p_approve and request_row.request_type = 'import_profile'
     and not private.valid_customer_profile_import(request_row.customer_id, request_row.payload -> 'profile') then raise exception 'The profile backup contains invalid or unsupported details.'; end if;
  update public.customer_data_access_requests set
    status = case when p_approve then 'approved' else 'rejected' end,
    reviewed_at = now(), reviewed_by = (select auth.uid()),
    review_note = nullif(left(coalesce(p_reason, ''), 500), '')
  where id = request_row.id;
  return jsonb_build_object('id', request_row.id, 'status', case when p_approve then 'approved' else 'rejected' end);
end
$function$;
revoke all on function public.review_customer_data_access_request(uuid, boolean, text) from public, anon;
grant execute on function public.review_customer_data_access_request(uuid, boolean, text) to authenticated;

create or replace function public.consume_customer_data_export_request(p_request_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare affected integer;
begin
  if (select auth.uid()) is null or (select private.is_punjab_csc_owner()) then return false; end if;
  update public.customer_data_access_requests set status = 'consumed', fulfilled_at = now()
  where id = p_request_id and customer_id = (select auth.uid()) and request_type = 'export' and status = 'approved';
  get diagnostics affected = row_count;
  return affected = 1;
end
$function$;
revoke all on function public.consume_customer_data_export_request(uuid) from public, anon;
grant execute on function public.consume_customer_data_export_request(uuid) to authenticated;

create or replace function public.apply_customer_profile_import(p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare request_row public.customer_data_access_requests%rowtype; profile_data jsonb;
begin
  if (select auth.uid()) is null or (select private.is_punjab_csc_owner()) then raise exception 'Sign in with your customer account to restore a profile backup.'; end if;
  select * into request_row from public.customer_data_access_requests
  where id = p_request_id and customer_id = (select auth.uid())
    and request_type = 'import_profile' and status = 'approved' for update;
  if not found then raise exception 'This profile import has not been approved.'; end if;
  profile_data := request_row.payload -> 'profile';
  if not private.valid_customer_profile_import((select auth.uid()), profile_data) then raise exception 'This profile backup is invalid or has unsupported fields.'; end if;
  insert into public.customer_profiles (
    user_id, full_name, mobile, profile_photo_path, date_of_birth, hobby,
    village, district, tehsil, state, gps_latitude, gps_longitude,
    gps_location_consented, family_members
  ) values (
    (select auth.uid()), btrim(profile_data ->> 'full_name'),
    regexp_replace(profile_data ->> 'mobile', '[^0-9]', '', 'g'),
    nullif(profile_data ->> 'profile_photo_path', ''),
    nullif(profile_data ->> 'date_of_birth', '')::date,
    nullif(profile_data ->> 'hobby', ''), nullif(profile_data ->> 'village', ''),
    nullif(profile_data ->> 'district', ''), nullif(profile_data ->> 'tehsil', ''),
    nullif(profile_data ->> 'state', ''), nullif(profile_data ->> 'gps_latitude', '')::numeric,
    nullif(profile_data ->> 'gps_longitude', '')::numeric,
    coalesce((profile_data ->> 'gps_location_consented')::boolean, false),
    coalesce(profile_data -> 'family_members', '[]'::jsonb)
  ) on conflict (user_id) do update set
    full_name = excluded.full_name, mobile = excluded.mobile,
    profile_photo_path = excluded.profile_photo_path, date_of_birth = excluded.date_of_birth,
    hobby = excluded.hobby, village = excluded.village, district = excluded.district,
    tehsil = excluded.tehsil, state = excluded.state, gps_latitude = excluded.gps_latitude,
    gps_longitude = excluded.gps_longitude, gps_location_consented = excluded.gps_location_consented,
    family_members = excluded.family_members, updated_at = now();
  update public.customer_data_access_requests set status = 'consumed', fulfilled_at = now() where id = request_row.id;
  return jsonb_build_object('status', 'imported');
end
$function$;
revoke all on function public.apply_customer_profile_import(uuid) from public, anon;
grant execute on function public.apply_customer_profile_import(uuid) to authenticated;

commit;