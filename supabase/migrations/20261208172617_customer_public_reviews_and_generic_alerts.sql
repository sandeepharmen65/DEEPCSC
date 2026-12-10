begin;

-- Keep historical WhatsApp consent records intact, but make the legacy columns
-- optional so new generic-only alerts do not need customer-data consent.
alter table public.website_customer_request_alert_dispatches
  alter column consent_version drop not null,
  alter column consented_at drop not null;

comment on table public.website_customer_request_alert_dispatches is
  'Private idempotency and delivery ledger for generic website activity alerts. Existing rows retain historical consent metadata; new generic alerts omit it and never store customer content.';

create table if not exists public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null
    constraint customer_reviews_display_name_length check (char_length(btrim(display_name)) between 1 and 80),
  rating smallint not null
    constraint customer_reviews_rating_range check (rating between 4 and 5),
  review_text text not null
    constraint customer_reviews_review_length check (
      char_length(btrim(review_text)) between 1 and 3000
      and cardinality(regexp_split_to_array(btrim(review_text), '[[:space:]]+')) >= 50
    ),
  public_consent boolean not null default false,
  moderation_status text not null default 'pending'
    constraint customer_reviews_moderation_status check (moderation_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists customer_reviews_customer_created_idx
  on public.customer_reviews (customer_id, created_at desc);

create index if not exists customer_reviews_public_approved_idx
  on public.customer_reviews (created_at desc)
  where moderation_status = 'approved' and public_consent and rating >= 4;

alter table public.customer_reviews enable row level security;
alter table public.customer_reviews force row level security;
revoke all on table public.customer_reviews from public, anon, authenticated;
grant select, insert on table public.customer_reviews to authenticated;
grant update (moderation_status) on table public.customer_reviews to authenticated;
grant select (id, display_name, rating, review_text, created_at, public_consent, moderation_status)
  on table public.customer_reviews to anon;

drop policy if exists "customer reads own reviews" on public.customer_reviews;
create policy "customer reads own reviews" on public.customer_reviews
  for select to authenticated
  using ((select auth.uid()) = customer_id);

drop policy if exists "customer creates own pending reviews" on public.customer_reviews;
create policy "customer creates own pending reviews" on public.customer_reviews
  for insert to authenticated
  with check (
    (select auth.uid()) = customer_id
    and moderation_status = 'pending'
    and rating >= 4
    and public_consent = true
  );

drop policy if exists "owner reads reviews with aal2" on public.customer_reviews;
create policy "owner reads reviews with aal2" on public.customer_reviews
  for select to authenticated
  using (
    lower((select auth.jwt() ->> 'email')) in ('sandeepharmen@gmail.com', 'deepcsc06@gmail.com', 'punjabcsco6@gmail.com')
    and (select auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "owner moderates reviews with aal2" on public.customer_reviews;
create policy "owner moderates reviews with aal2" on public.customer_reviews
  for update to authenticated
  using (
    lower((select auth.jwt() ->> 'email')) in ('sandeepharmen@gmail.com', 'deepcsc06@gmail.com', 'punjabcsco6@gmail.com')
    and (select auth.jwt() ->> 'aal') = 'aal2'
  )
  with check (
    lower((select auth.jwt() ->> 'email')) in ('sandeepharmen@gmail.com', 'deepcsc06@gmail.com', 'punjabcsco6@gmail.com')
    and (select auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "public reads approved positive reviews" on public.customer_reviews;
create policy "public reads approved positive reviews" on public.customer_reviews
  for select to anon, authenticated
  using (
    moderation_status = 'approved'
    and public_consent
    and rating >= 4
  );

comment on table public.customer_reviews is
  'Customer feedback stays private unless the customer consents to public display and the AAL2 owner approves it. Only approved 4- and 5-star reviews are publicly readable.';

commit;
