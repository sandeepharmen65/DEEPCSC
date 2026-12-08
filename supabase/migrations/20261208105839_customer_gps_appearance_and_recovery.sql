-- Customer controls, optional doorstep GPS, and the public visual settings.
-- Application and document deletion is recoverable until the customer chooses
-- the existing permanent-delete action from their own account.

alter table public.customer_applications
  add column if not exists deleted_at timestamptz,
  add column if not exists location_latitude double precision,
  add column if not exists location_longitude double precision,
  add column if not exists location_accuracy_m double precision,
  add column if not exists location_sharing_consented boolean not null default false,
  add column if not exists location_captured_at timestamptz;

alter table public.customer_applications
  drop constraint if exists customer_applications_optional_location_check;
alter table public.customer_applications
  add constraint customer_applications_optional_location_check check (
    (location_latitude is null
      and location_longitude is null
      and location_accuracy_m is null
      and location_sharing_consented = false
      and location_captured_at is null)
    or
    (location_latitude between -90 and 90
      and location_longitude between -180 and 180
      and location_accuracy_m > 0 and location_accuracy_m <= 20000
      and location_sharing_consented = true
      and location_captured_at is not null
      and service = 'Home visit request')
  );

alter table public.customer_documents
  add column if not exists deleted_at timestamptz;

create table if not exists public.site_appearance (
  id smallint primary key default 1 constraint site_appearance_singleton_check check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint site_appearance_settings_check check (
    jsonb_typeof(settings) = 'object' and pg_column_size(settings) <= 4096
  )
);

alter table public.site_appearance enable row level security;
alter table public.site_appearance force row level security;
revoke all on public.site_appearance from public, anon, authenticated;
grant select on public.site_appearance to anon, authenticated;
grant insert (id, settings, updated_at), update (settings, updated_at)
  on public.site_appearance to authenticated;

drop policy if exists "public reads site appearance" on public.site_appearance;
create policy "public reads site appearance" on public.site_appearance
  for select to anon, authenticated using (id = 1);
drop policy if exists "owner publishes site appearance with aal2" on public.site_appearance;
create policy "owner publishes site appearance with aal2" on public.site_appearance
  for insert to authenticated
  with check (id = 1 and (select private.is_punjab_csc_owner()));
drop policy if exists "owner updates site appearance with aal2" on public.site_appearance;
create policy "owner updates site appearance with aal2" on public.site_appearance
  for update to authenticated
  using (id = 1 and (select private.is_punjab_csc_owner()))
  with check (id = 1 and (select private.is_punjab_csc_owner()));

drop policy if exists "customer updates own application details and recycle state" on public.customer_applications;
create policy "customer updates own application details and recycle state"
  on public.customer_applications for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

revoke insert, update on public.customer_applications from public, anon, authenticated;
revoke insert (
  owner_id, service, applicant_name, mobile, contact_email, notes,
  location_latitude, location_longitude, location_accuracy_m, location_sharing_consented
) on public.customer_applications from anon, authenticated;
revoke update (
  status, applicant_name, mobile, contact_email, notes, deleted_at
) on public.customer_applications from anon, authenticated;
grant insert (
  owner_id, service, applicant_name, mobile, contact_email, notes,
  location_latitude, location_longitude, location_accuracy_m, location_sharing_consented
) on public.customer_applications to authenticated;
grant update (
  status, applicant_name, mobile, contact_email, notes, deleted_at
) on public.customer_applications to authenticated;

revoke update on public.customer_documents from public, anon, authenticated;
grant update (deleted_at) on public.customer_documents to authenticated;
drop policy if exists "customer archives own document record" on public.customer_documents;
create policy "customer archives own document record" on public.customer_documents
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create or replace function private.prepare_customer_application_location()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.location_latitude is null and new.location_longitude is null then
    new.location_accuracy_m := null;
    new.location_sharing_consented := false;
    new.location_captured_at := null;
    return new;
  end if;

  if new.location_latitude is null or new.location_longitude is null
     or new.location_accuracy_m is null
     or new.location_sharing_consented is distinct from true
     or new.service <> 'Home visit request' then
    raise exception 'A location can only be saved for a consented home-visit request.';
  end if;

  new.location_captured_at := pg_catalog.clock_timestamp();
  return new;
end
$function$;

revoke all on function private.prepare_customer_application_location() from public, anon, authenticated;
drop trigger if exists customer_application_prepare_location on public.customer_applications;
create trigger customer_application_prepare_location
  before insert on public.customer_applications
  for each row execute function private.prepare_customer_application_location();

create or replace function private.guard_customer_application_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.id is distinct from old.id
     or new.owner_id is distinct from old.owner_id
     or new.service is distinct from old.service
     or new.application_number is distinct from old.application_number
     or new.created_at is distinct from old.created_at
     or new.location_latitude is distinct from old.location_latitude
     or new.location_longitude is distinct from old.location_longitude
     or new.location_accuracy_m is distinct from old.location_accuracy_m
     or new.location_sharing_consented is distinct from old.location_sharing_consented
     or new.location_captured_at is distinct from old.location_captured_at then
    raise exception 'Request identity and captured location are immutable.';
  end if;

  if (select private.is_punjab_csc_owner()) then
    if new.applicant_name is distinct from old.applicant_name
       or new.mobile is distinct from old.mobile
       or new.contact_email is distinct from old.contact_email
       or new.notes is distinct from old.notes
       or new.deleted_at is distinct from old.deleted_at then
      raise exception 'The owner may update request status only.';
    end if;
  elsif new.status is distinct from old.status then
    raise exception 'Customers cannot change the request status.';
  end if;

  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end
$function$;

revoke all on function private.guard_customer_application_update() from public, anon, authenticated;
drop trigger if exists customer_application_guard_update on public.customer_applications;
create trigger customer_application_guard_update
  before update on public.customer_applications
  for each row execute function private.guard_customer_application_update();

drop policy if exists "customer reads own active private documents" on storage.objects;
drop policy if exists "customer reads own private documents" on storage.objects;
create policy "customer reads active own private documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'deep-csc-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and owner_id = (select auth.uid())::text
    and exists (
      select 1
      from public.customer_documents d
      join public.customer_applications a on a.id = d.application_id
      where d.object_path = storage.objects.name
        and d.owner_id = (select auth.uid())
        and d.deleted_at is null
        and a.deleted_at is null
    )
  );
