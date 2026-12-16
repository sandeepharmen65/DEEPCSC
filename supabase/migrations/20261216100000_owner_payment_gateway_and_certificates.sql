-- Private CSC certificates and owner-only payment setup support.
-- Payment preferences remain drafts; no gateway is enabled by this migration.

begin;

create table public.owner_business_certificates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  category text not null check (category in ('csc_certificate','business_registration','identity','bank','address','other')),
  issuer text check (issuer is null or char_length(issuer) <= 120),
  issued_on date,
  expires_on date,
  object_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  file_size_bytes bigint not null check (file_size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  constraint owner_business_certificates_dates_check check (expires_on is null or issued_on is null or expires_on >= issued_on),
  constraint owner_business_certificates_path_owner_check check (
    split_part(object_path, '/', 1) = owner_id::text
    and split_part(object_path, '/', 2) <> ''
    and split_part(object_path, '/', 3) = ''
  )
);

create index owner_business_certificates_owner_created_idx
  on public.owner_business_certificates (owner_id, created_at desc);

alter table public.owner_business_certificates enable row level security;
alter table public.owner_business_certificates force row level security;
revoke all on public.owner_business_certificates from public, anon, authenticated;
grant select, insert, delete on public.owner_business_certificates to authenticated;

create policy "verified owner reads own CSC certificates" on public.owner_business_certificates
  for select to authenticated
  using ((select private.is_punjab_csc_owner()) and owner_id = (select auth.uid()));
create policy "verified owner adds own CSC certificates" on public.owner_business_certificates
  for insert to authenticated
  with check ((select private.is_punjab_csc_owner()) and owner_id = (select auth.uid()));
create policy "verified owner deletes own CSC certificates" on public.owner_business_certificates
  for delete to authenticated
  using ((select private.is_punjab_csc_owner()) and owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'deep-csc-owner-certificates',
  'deep-csc-owner-certificates',
  false,
  10485760,
  array['application/pdf','image/jpeg','image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "verified owner uploads CSC certificates" on storage.objects;
create policy "verified owner uploads CSC certificates" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deep-csc-owner-certificates'
    and (select private.is_punjab_csc_owner())
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );

drop policy if exists "verified owner reads CSC certificates" on storage.objects;
create policy "verified owner reads CSC certificates" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deep-csc-owner-certificates'
    and (select private.is_punjab_csc_owner())
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );

drop policy if exists "verified owner deletes CSC certificates" on storage.objects;
create policy "verified owner deletes CSC certificates" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'deep-csc-owner-certificates'
    and (select private.is_punjab_csc_owner())
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );

commit;
