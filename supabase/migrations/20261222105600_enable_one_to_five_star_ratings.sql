begin;

alter table public.customer_reviews
  drop constraint if exists customer_reviews_rating_range;

alter table public.customer_reviews
  add constraint customer_reviews_rating_range check (rating between 1 and 5);

drop policy if exists "customer creates own pending reviews" on public.customer_reviews;
create policy "customer creates own pending reviews" on public.customer_reviews
  for insert to authenticated
  with check (
    (select auth.uid()) = customer_id
    and moderation_status = 'pending'
    and rating between 1 and 5
    and (
      (rating < 4 and public_consent = false)
      or (rating >= 4 and public_consent = true)
    )
  );

comment on table public.customer_reviews is
  'Customer ratings from 1 to 5 stay private unless the customer consents to public display and the AAL2 owner approves them. Only approved 4- and 5-star reviews are publicly readable.';

commit;
