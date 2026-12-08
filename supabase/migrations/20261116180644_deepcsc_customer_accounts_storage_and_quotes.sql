
-- Customer account profiles: contact phone is not treated as OTP-verified.
create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;
alter table public.customer_profiles force row level security;
revoke all on public.customer_profiles from anon, public;
grant select, insert, update on public.customer_profiles to authenticated;
drop policy if exists "customer reads own profile" on public.customer_profiles;
create policy "customer reads own profile" on public.customer_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "customer creates own profile" on public.customer_profiles;
create policy "customer creates own profile" on public.customer_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "customer updates own profile" on public.customer_profiles;
create policy "customer updates own profile" on public.customer_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.customer_applications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (char_length(service) between 1 and 180),
  applicant_name text not null check (char_length(applicant_name) between 1 and 120),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  contact_email text,
  notes text not null default '' check (char_length(notes) <= 5000),
  status text not null default 'new' check (status in ('new','in_review','waiting_customer','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customer_applications_owner_created_idx
  on public.customer_applications(owner_id, created_at desc);
alter table public.customer_applications enable row level security;
alter table public.customer_applications force row level security;
revoke all on public.customer_applications from anon, public;
grant select, insert on public.customer_applications to authenticated;
drop policy if exists "customer reads own applications" on public.customer_applications;
create policy "customer reads own applications" on public.customer_applications
  for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "customer creates own applications" on public.customer_applications;
create policy "customer creates own applications" on public.customer_applications
  for insert to authenticated with check (
    (select auth.uid()) = owner_id and status = 'new'
  );

create table if not exists public.customer_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.customer_applications(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  object_path text not null unique,
  original_name text not null check (char_length(original_name) between 1 and 180),
  media_type text not null check (media_type in ('image/jpeg','image/png','application/pdf')),
  file_size_bytes integer not null check (file_size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  constraint customer_documents_path_owner check (split_part(object_path, '/', 1) = owner_id::text)
);
create index if not exists customer_documents_app_idx on public.customer_documents(application_id, created_at);
alter table public.customer_documents enable row level security;
alter table public.customer_documents force row level security;
revoke all on public.customer_documents from anon, public;
grant select, insert, delete on public.customer_documents to authenticated;
drop policy if exists "customer reads own document records" on public.customer_documents;
create policy "customer reads own document records" on public.customer_documents
  for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "customer creates document record for own application" on public.customer_documents;
create policy "customer creates document record for own application" on public.customer_documents
  for insert to authenticated with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.customer_applications a
      where a.id = application_id and a.owner_id = (select auth.uid())
    )
  );
drop policy if exists "customer deletes own document record" on public.customer_documents;
create policy "customer deletes own document record" on public.customer_documents
  for delete to authenticated using ((select auth.uid()) = owner_id);

-- Quotes can only be issued by a trusted server/admin after document review.
create table if not exists public.payment_quotes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.customer_applications(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (char_length(service) between 1 and 180),
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'approved' check (status in ('approved','paid','expired','cancelled')),
  expires_at timestamptz not null,
  gateway_order_id text unique,
  gateway_payment_id text unique,
  created_at timestamptz not null default now()
);
alter table public.payment_quotes enable row level security;
alter table public.payment_quotes force row level security;
revoke all on public.payment_quotes from anon, public, authenticated;
grant select on public.payment_quotes to authenticated;
drop policy if exists "customer reads own quotes" on public.payment_quotes;
create policy "customer reads own quotes" on public.payment_quotes
  for select to authenticated using ((select auth.uid()) = owner_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deep-csc-private-documents', 'deep-csc-private-documents', false, 10485760,
        array['image/jpeg','image/png','application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "customer uploads into own folder" on storage.objects;
create policy "customer uploads into own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'deep-csc-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );
drop policy if exists "customer reads own private documents" on storage.objects;
create policy "customer reads own private documents" on storage.objects
  for select to authenticated using (
    bucket_id = 'deep-csc-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );
drop policy if exists "customer deletes own private documents" on storage.objects;
create policy "customer deletes own private documents" on storage.objects
  for delete to authenticated using (
    bucket_id = 'deep-csc-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and owner_id = (select auth.uid()::text)
  );
;
