-- Customer edits are staged as private requests. Only an AAL2 owner can apply
-- them; the source rows remain unchanged until the review RPC commits.

begin;

create table if not exists public.customer_change_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'application', 'document')),
  target_id uuid not null,
  action text not null check (action in ('update', 'archive', 'restore', 'delete')),
  payload jsonb not null default '{}'::jsonb check (
    jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 8192
  ),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text check (review_note is null or char_length(review_note) <= 500),
  check (
    (status = 'pending' and reviewed_at is null and reviewed_by is null)
    or (status <> 'pending' and reviewed_at is not null and reviewed_by is not null)
  )
);

create index if not exists customer_change_requests_owner_queue_idx
  on public.customer_change_requests (status, requested_at desc);
create index if not exists customer_change_requests_customer_idx
  on public.customer_change_requests (customer_id, requested_at desc);
create unique index if not exists customer_change_requests_one_pending_target_idx
  on public.customer_change_requests (customer_id, target_type, target_id)
  where status = 'pending';

alter table public.customer_change_requests enable row level security;
alter table public.customer_change_requests force row level security;
revoke all on public.customer_change_requests from public, anon, authenticated;
grant select (id, customer_id, target_type, target_id, action, payload, status, requested_at, reviewed_at, reviewed_by, review_note)
  on public.customer_change_requests to authenticated;
grant insert (customer_id, target_type, target_id, action, payload)
  on public.customer_change_requests to authenticated;

drop policy if exists "customers read own change requests" on public.customer_change_requests;
create policy "customers read own change requests"
  on public.customer_change_requests for select to authenticated
  using (customer_id = (select auth.uid()));
drop policy if exists "owner reads change requests with aal2" on public.customer_change_requests;
create policy "owner reads change requests with aal2"
  on public.customer_change_requests for select to authenticated
  using ((select private.is_punjab_csc_owner()));
drop policy if exists "owner review rpc reads change requests with aal2" on public.customer_change_requests;
create policy "owner review rpc reads change requests with aal2"
  on public.customer_change_requests for select to public
  using ((select private.is_punjab_csc_owner()));
drop policy if exists "owner reviews change requests with aal2" on public.customer_change_requests;
create policy "owner reviews change requests with aal2"
  on public.customer_change_requests for update to public
  using ((select private.is_punjab_csc_owner()))
  with check ((select private.is_punjab_csc_owner()));
drop policy if exists "owner purges approved deletion history with aal2" on public.customer_change_requests;
create policy "owner purges approved deletion history with aal2"
  on public.customer_change_requests for delete to public
  using ((select private.is_punjab_csc_owner()));
drop policy if exists "customers submit own change requests" on public.customer_change_requests;
create policy "customers submit own change requests"
  on public.customer_change_requests for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and not (select private.is_punjab_csc_owner())
    and (
      (target_type = 'profile' and target_id = (select auth.uid()))
      or (target_type = 'application' and exists (
        select 1 from public.customer_applications a
        where a.id = target_id and a.owner_id = (select auth.uid())
      ))
      or (target_type = 'document' and exists (
        select 1 from public.customer_documents d
        where d.id = target_id and d.owner_id = (select auth.uid())
      ))
    )
    and (
      (target_type = 'profile' and action = 'update')
      or (target_type = 'application' and action in ('update', 'archive', 'restore', 'delete'))
      or (target_type = 'document' and action in ('archive', 'restore', 'delete'))
    )
    and (action = 'update' or payload = '{}'::jsonb)
  );

-- Stop direct customer edits, archive/restore, and document deletion. New
-- applications and first-time profile creation retain their existing flows.
drop policy if exists "customer updates own profile" on public.customer_profiles;
revoke update on public.customer_profiles from public, anon, authenticated;
drop policy if exists "owner applies approved profile changes with aal2" on public.customer_profiles;
drop policy if exists "owner review rpc reads profiles with aal2" on public.customer_profiles;
create policy "owner review rpc reads profiles with aal2"
  on public.customer_profiles for select to public
  using ((select private.is_punjab_csc_owner()));
create policy "owner applies approved profile changes with aal2"
  on public.customer_profiles for update to public
  using ((select private.is_punjab_csc_owner()))
  with check ((select private.is_punjab_csc_owner()));

drop policy if exists "customer updates own application details and recycle state" on public.customer_applications;
drop policy if exists "customer deletes own application" on public.customer_applications;
revoke update on public.customer_applications from public, anon, authenticated;
grant update (status) on public.customer_applications to authenticated;
revoke delete on public.customer_applications from public, anon, authenticated;
drop policy if exists "owner applies approved application changes with aal2" on public.customer_applications;
drop policy if exists "owner review rpc reads applications with aal2" on public.customer_applications;
create policy "owner review rpc reads applications with aal2"
  on public.customer_applications for select to public
  using ((select private.is_punjab_csc_owner()));
create policy "owner applies approved application changes with aal2"
  on public.customer_applications for update to public
  using ((select private.is_punjab_csc_owner()))
  with check ((select private.is_punjab_csc_owner()));
drop policy if exists "owner applies approved application deletions with aal2" on public.customer_applications;
create policy "owner applies approved application deletions with aal2"
  on public.customer_applications for delete to public
  using ((select private.is_punjab_csc_owner()));

drop policy if exists "customer archives own document record" on public.customer_documents;
drop policy if exists "customer deletes own document record" on public.customer_documents;
revoke update, delete on public.customer_documents from public, anon, authenticated;
drop policy if exists "owner applies approved document changes with aal2" on public.customer_documents;
drop policy if exists "owner review rpc reads documents with aal2" on public.customer_documents;
create policy "owner review rpc reads documents with aal2"
  on public.customer_documents for select to public
  using ((select private.is_punjab_csc_owner()));
create policy "owner applies approved document changes with aal2"
  on public.customer_documents for update to public
  using ((select private.is_punjab_csc_owner()))
  with check ((select private.is_punjab_csc_owner()));
drop policy if exists "owner applies approved document deletions with aal2" on public.customer_documents;
create policy "owner applies approved document deletions with aal2"
  on public.customer_documents for delete to public
  using ((select private.is_punjab_csc_owner()));

drop policy if exists "customer deletes own private documents" on storage.objects;
drop policy if exists "customer removes unlinked failed uploads" on storage.objects;
create policy "customer removes unlinked failed uploads"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'deep-csc-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and owner_id = (select auth.uid())::text
    and not exists (
      select 1 from public.customer_documents d
      where d.object_path = storage.objects.name
        and d.owner_id = (select auth.uid())
    )
  );
drop policy if exists "owner deletes private files with aal2" on storage.objects;
create policy "owner deletes private files with aal2"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'deep-csc-private-documents'
    and (select private.is_punjab_csc_owner())
  );

-- Existing application guard permits the owner to change status only. The
-- review RPC sets a transaction-local flag after verifying owner AAL2.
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
    if coalesce(pg_catalog.current_setting('app.customer_change_approval', true), '') <> 'approved'
       and (new.applicant_name is distinct from old.applicant_name
         or new.mobile is distinct from old.mobile
         or new.contact_email is distinct from old.contact_email
         or new.notes is distinct from old.notes
         or new.deleted_at is distinct from old.deleted_at) then
      raise exception 'Customer data changes must use the owner approval workflow.';
    end if;
  elsif new.status is distinct from old.status then
    raise exception 'Customers cannot change the request status.';
  end if;

  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end
$function$;
revoke all on function private.guard_customer_application_update() from public, anon, authenticated;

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
         or v_payload - 'full_name' - 'mobile' <> '{}'::jsonb then
        raise exception 'Profile change fields are invalid.';
      end if;
      v_name := pg_catalog.btrim(v_payload ->> 'full_name');
      v_mobile := v_payload ->> 'mobile';
      if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 120
         or v_mobile !~ '^[6-9][0-9]{9}$' then
        raise exception 'Profile name or mobile number is invalid.';
      end if;
      update public.customer_profiles
         set full_name = v_name, mobile = v_mobile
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
       where target_type = 'application'
         and target_id = change_row.target_id
         and id <> change_row.id;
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
       where target_type = 'document'
         and target_id = change_row.target_id
         and id <> change_row.id;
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
