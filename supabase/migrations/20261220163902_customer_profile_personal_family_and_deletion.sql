begin;

alter table public.customer_profiles
  add column if not exists profile_photo_path text,
  add column if not exists date_of_birth date,
  add column if not exists hobby text,
  add column if not exists village text,
  add column if not exists district text,
  add column if not exists tehsil text,
  add column if not exists state text,
  add column if not exists gps_latitude numeric(9,6),
  add column if not exists gps_longitude numeric(9,6),
  add column if not exists gps_location_consented boolean not null default false,
  add column if not exists family_members jsonb not null default '[]'::jsonb;

create or replace function private.valid_customer_family_members(p_members jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $function$
declare
  member_row jsonb;
  relationship text;
  member_name text;
begin
  if p_members is null or pg_catalog.jsonb_typeof(p_members) <> 'array' then
    return false;
  end if;
  if pg_catalog.jsonb_array_length(p_members) > 20 then
    return false;
  end if;
  for member_row in select value from pg_catalog.jsonb_array_elements(p_members) loop
    if pg_catalog.jsonb_typeof(member_row) <> 'object'
       or member_row - 'relationship' - 'full_name' <> '{}'::jsonb
       or not (member_row ? 'relationship' and member_row ? 'full_name') then
      return false;
    end if;
    relationship := member_row ->> 'relationship';
    member_name := pg_catalog.btrim(member_row ->> 'full_name');
    if relationship not in ('mother', 'father', 'sister', 'brother')
       or pg_catalog.char_length(member_name) < 2
       or pg_catalog.char_length(member_name) > 100 then
      return false;
    end if;
  end loop;
  return true;
end
$function$;
revoke all on function private.valid_customer_family_members(jsonb) from public, anon, authenticated;
grant execute on function private.valid_customer_family_members(jsonb) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deep-csc-profile-photos', 'deep-csc-profile-photos', false, 2097152,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 2097152,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "customer uploads own private profile photos" on storage.objects;
create policy "customer uploads own private profile photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'deep-csc-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (storage.foldername(name))[2] = 'profile'
    and owner_id = (select auth.uid()::text)
  );
drop policy if exists "customer reads own private profile photos" on storage.objects;
create policy "customer reads own private profile photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'deep-csc-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (storage.foldername(name))[2] = 'profile'
    and owner_id = (select auth.uid()::text)
  );

alter table public.customer_profiles
  drop constraint if exists customer_profiles_photo_path_owner_prefix,
  drop constraint if exists customer_profiles_date_of_birth_range,
  drop constraint if exists customer_profiles_hobby_length,
  drop constraint if exists customer_profiles_address_lengths,
  drop constraint if exists customer_profiles_gps_pair,
  drop constraint if exists customer_profiles_gps_consent,
  drop constraint if exists customer_profiles_family_members_valid;

alter table public.customer_profiles
  add constraint customer_profiles_photo_path_owner_prefix check (
    profile_photo_path is null or profile_photo_path like user_id::text || '/profile/%'
  ),
  add constraint customer_profiles_date_of_birth_range check (
    date_of_birth is null or date_of_birth between date '1900-01-01' and date '2100-12-31'
  ),
  add constraint customer_profiles_hobby_length check (
    hobby is null or pg_catalog.char_length(hobby) <= 160
  ),
  add constraint customer_profiles_address_lengths check (
    (village is null or pg_catalog.char_length(village) <= 100)
    and (district is null or pg_catalog.char_length(district) <= 100)
    and (tehsil is null or pg_catalog.char_length(tehsil) <= 100)
    and (state is null or pg_catalog.char_length(state) <= 80)
  ),
  add constraint customer_profiles_gps_pair check (
    (gps_latitude is null and gps_longitude is null)
    or (gps_latitude is not null and gps_longitude is not null
        and gps_latitude between -90 and 90 and gps_longitude between -180 and 180)
  ),
  add constraint customer_profiles_gps_consent check (
    (gps_latitude is null and gps_longitude is null) or gps_location_consented
  ),
  add constraint customer_profiles_family_members_valid check (
    private.valid_customer_family_members(family_members)
  );

create or replace function private.guard_customer_profile_personal_data()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.date_of_birth is not null and new.date_of_birth > current_date then
    raise exception 'Date of birth cannot be in the future.';
  end if;
  if not private.valid_customer_family_members(new.family_members) then
    raise exception 'Family details are invalid.';
  end if;
  if new.profile_photo_path is not null and new.profile_photo_path !~ ('^' || new.user_id::text || '/profile/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception 'Profile photo path is invalid.';
  end if;
  return new;
end
$function$;
revoke all on function private.guard_customer_profile_personal_data() from public, anon, authenticated;
drop trigger if exists customer_profiles_guard_personal_data on public.customer_profiles;
create trigger customer_profiles_guard_personal_data
  before insert or update on public.customer_profiles
  for each row execute function private.guard_customer_profile_personal_data();

revoke all on public.customer_profiles from anon, authenticated;
grant select (
  user_id, full_name, mobile, created_at, updated_at, profile_photo_path,
  date_of_birth, hobby, village, district, tehsil, state,
  gps_latitude, gps_longitude, gps_location_consented, family_members
) on public.customer_profiles to authenticated;
grant insert (
  user_id, full_name, mobile, profile_photo_path, date_of_birth, hobby,
  village, district, tehsil, state, gps_latitude, gps_longitude,
  gps_location_consented, family_members
) on public.customer_profiles to authenticated;

create or replace function public.review_customer_change_request(
  p_request_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  change_row public.customer_change_requests%rowtype;
  v_name text;
  v_mobile text;
  v_email text;
  v_notes text;
  v_payload jsonb;
  v_photo text;
  v_birth_date date;
  v_hobby text;
  v_village text;
  v_district text;
  v_tehsil text;
  v_state text;
  v_latitude numeric;
  v_longitude numeric;
  v_location_consented boolean;
  v_family jsonb;
begin
  if not (select private.is_punjab_csc_owner()) then
    raise exception 'Owner authenticator verification is required.' using errcode = '42501';
  end if;
  if p_approve is null then raise exception 'Choose approve or reject.'; end if;
  if p_reason is not null and pg_catalog.char_length(p_reason) > 500 then
    raise exception 'Review note must be 500 characters or fewer.';
  end if;

  select * into change_row
    from public.customer_change_requests
   where id = p_request_id and status = 'pending'
   for update;
  if not found then
    raise exception 'This request is no longer pending. Refresh the dashboard.';
  end if;

  if not p_approve then
    update public.customer_change_requests
       set status = 'rejected', reviewed_at = pg_catalog.clock_timestamp(),
           reviewed_by = (select auth.uid()), review_note = nullif(pg_catalog.btrim(p_reason), '')
     where id = change_row.id;
    return pg_catalog.jsonb_build_object('id', change_row.id, 'status', 'rejected');
  end if;

  v_payload := change_row.payload;
  if change_row.target_type = 'profile' then
    if change_row.target_id <> change_row.customer_id then
      raise exception 'Profile request target is invalid.';
    end if;
    if change_row.action = 'update' then
      if not (v_payload ? 'full_name' and v_payload ? 'mobile')
         or v_payload - 'full_name' - 'mobile' - 'profile_photo_path'
            - 'date_of_birth' - 'hobby' - 'village' - 'district' - 'tehsil'
            - 'state' - 'gps_latitude' - 'gps_longitude'
            - 'gps_location_consented' - 'family_members' <> '{}'::jsonb then
        raise exception 'Profile change fields are invalid.';
      end if;
      v_name := pg_catalog.btrim(v_payload ->> 'full_name');
      v_mobile := v_payload ->> 'mobile';
      if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 120
         or v_mobile !~ '^[6-9][0-9]{9}$' then
        raise exception 'Profile name or mobile number is invalid.';
      end if;
      if v_payload ? 'profile_photo_path' then
        v_photo := nullif(v_payload ->> 'profile_photo_path', '');
        if v_photo is not null and v_photo !~ ('^' || change_row.customer_id::text || '/profile/[0-9a-f-]{36}\.(jpg|png|webp)$') then
          raise exception 'Profile photo path is invalid.';
        end if;
      end if;
      if v_payload ? 'date_of_birth' then
        v_birth_date := nullif(v_payload ->> 'date_of_birth', '')::date;
        if v_birth_date is not null and (v_birth_date < date '1900-01-01' or v_birth_date > current_date) then
          raise exception 'Date of birth is invalid.';
        end if;
      end if;
      if v_payload ? 'hobby' then
        v_hobby := nullif(pg_catalog.btrim(v_payload ->> 'hobby'), '');
        if v_hobby is not null and pg_catalog.char_length(v_hobby) > 160 then raise exception 'Hobby is too long.'; end if;
      end if;
      if v_payload ? 'village' then v_village := nullif(pg_catalog.btrim(v_payload ->> 'village'), ''); end if;
      if v_payload ? 'district' then v_district := nullif(pg_catalog.btrim(v_payload ->> 'district'), ''); end if;
      if v_payload ? 'tehsil' then v_tehsil := nullif(pg_catalog.btrim(v_payload ->> 'tehsil'), ''); end if;
      if v_payload ? 'state' then v_state := nullif(pg_catalog.btrim(v_payload ->> 'state'), ''); end if;
      if (v_village is not null and pg_catalog.char_length(v_village) > 100)
         or (v_district is not null and pg_catalog.char_length(v_district) > 100)
         or (v_tehsil is not null and pg_catalog.char_length(v_tehsil) > 100)
         or (v_state is not null and pg_catalog.char_length(v_state) > 80) then
        raise exception 'Address details are too long.';
      end if;
      if v_payload ? 'gps_latitude' then v_latitude := nullif(v_payload ->> 'gps_latitude', '')::numeric; end if;
      if v_payload ? 'gps_longitude' then v_longitude := nullif(v_payload ->> 'gps_longitude', '')::numeric; end if;
      if v_payload ? 'gps_location_consented' then v_location_consented := (v_payload ->> 'gps_location_consented')::boolean; end if;
      if (v_latitude is null) <> (v_longitude is null)
         or (v_latitude is not null and (v_latitude < -90 or v_latitude > 90 or v_longitude < -180 or v_longitude > 180))
         or (v_latitude is not null and not coalesce(v_location_consented, false)) then
        raise exception 'GPS location needs valid coordinates and customer consent.';
      end if;
      if v_payload ? 'family_members' then
        v_family := v_payload -> 'family_members';
        if not private.valid_customer_family_members(v_family) then raise exception 'Family details are invalid.'; end if;
      end if;
      update public.customer_profiles
         set full_name = v_name,
             mobile = v_mobile,
             profile_photo_path = case when v_payload ? 'profile_photo_path' then v_photo else profile_photo_path end,
             date_of_birth = case when v_payload ? 'date_of_birth' then v_birth_date else date_of_birth end,
             hobby = case when v_payload ? 'hobby' then v_hobby else hobby end,
             village = case when v_payload ? 'village' then v_village else village end,
             district = case when v_payload ? 'district' then v_district else district end,
             tehsil = case when v_payload ? 'tehsil' then v_tehsil else tehsil end,
             state = case when v_payload ? 'state' then v_state else state end,
             gps_latitude = case when v_payload ? 'gps_latitude' then v_latitude else gps_latitude end,
             gps_longitude = case when v_payload ? 'gps_longitude' then v_longitude else gps_longitude end,
             gps_location_consented = case when v_payload ? 'gps_location_consented' then coalesce(v_location_consented, false) else gps_location_consented end,
             family_members = case when v_payload ? 'family_members' then v_family else family_members end
       where user_id = change_row.customer_id;
      if not found then raise exception 'The customer profile no longer exists.'; end if;
    else
      raise exception 'This profile action is not supported.';
    end if;
  elsif change_row.target_type = 'application' then
    if change_row.action = 'update' then
      if not (v_payload ? 'applicant_name' and v_payload ? 'mobile' and v_payload ? 'contact_email' and v_payload ? 'notes')
         or v_payload - 'applicant_name' - 'mobile' - 'contact_email' - 'notes' <> '{}'::jsonb then
        raise exception 'Application change fields are invalid.';
      end if;
      v_name := pg_catalog.btrim(v_payload ->> 'applicant_name');
      v_mobile := v_payload ->> 'mobile';
      v_email := nullif(pg_catalog.btrim(v_payload ->> 'contact_email'), '');
      v_notes := coalesce(v_payload ->> 'notes', '');
      if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 120
         or v_mobile !~ '^[6-9][0-9]{9}$'
         or (v_email is not null and (pg_catalog.char_length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
         or pg_catalog.char_length(v_notes) > 5000 then
        raise exception 'Application change values are invalid.';
      end if;
      perform pg_catalog.set_config('app.customer_change_approval', 'approved', true);
      update public.customer_applications
         set applicant_name = v_name, mobile = v_mobile, contact_email = v_email, notes = v_notes
       where id = change_row.target_id and owner_id = change_row.customer_id;
      if not found then raise exception 'The customer application no longer exists.'; end if;
    elsif change_row.action in ('archive', 'restore') then
      perform pg_catalog.set_config('app.customer_change_approval', 'approved', true);
      update public.customer_applications
         set deleted_at = case when change_row.action = 'archive' then pg_catalog.clock_timestamp() else null end
       where id = change_row.target_id and owner_id = change_row.customer_id;
      if not found then raise exception 'The customer application no longer exists.'; end if;
    elsif change_row.action = 'delete' then
      delete from public.customer_change_requests
       where target_type = 'application' and target_id = change_row.target_id and id <> change_row.id;
      delete from public.customer_applications
       where id = change_row.target_id and owner_id = change_row.customer_id;
      if not found then raise exception 'The customer application no longer exists.'; end if;
    else
      raise exception 'This application action is not supported.';
    end if;
  elsif change_row.target_type = 'document' then
    if change_row.action in ('archive', 'restore') then
      update public.customer_documents
         set deleted_at = case when change_row.action = 'archive' then pg_catalog.clock_timestamp() else null end
       where id = change_row.target_id and owner_id = change_row.customer_id;
      if not found then raise exception 'The customer document no longer exists.'; end if;
    elsif change_row.action = 'delete' then
      delete from public.customer_change_requests
       where target_type = 'document' and target_id = change_row.target_id and id <> change_row.id;
      delete from public.customer_documents
       where id = change_row.target_id and owner_id = change_row.customer_id;
      if not found then raise exception 'The customer document no longer exists.'; end if;
    else
      raise exception 'This document action is not supported.';
    end if;
  else
    raise exception 'This change request type is not supported.';
  end if;

  update public.customer_change_requests
     set status = 'approved', reviewed_at = pg_catalog.clock_timestamp(),
         reviewed_by = (select auth.uid()), review_note = nullif(pg_catalog.btrim(p_reason), '')
   where id = change_row.id;
  return pg_catalog.jsonb_build_object('id', change_row.id, 'status', 'approved');
end
$function$;

revoke all on function public.review_customer_change_request(uuid, boolean, text) from public, anon;
grant execute on function public.review_customer_change_request(uuid, boolean, text) to authenticated;

commit;
