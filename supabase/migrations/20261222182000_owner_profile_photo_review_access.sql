begin;

create policy "owner reads private customer profile photos with aal2"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'deep-csc-profile-photos'
    and (select private.is_punjab_csc_owner())
  );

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
    'profile_photo_path', profile.profile_photo_path,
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

commit;
