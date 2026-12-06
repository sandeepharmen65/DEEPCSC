begin;

-- Store explicit per-application consent and delivery state without copying
-- customer names, phone numbers, notes, uploaded files or identity details.
create table if not exists public.website_customer_request_alert_dispatches (
  application_id uuid primary key references public.customer_applications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_version text not null check (consent_version = 'limited-summary-v1'),
  delivery_status text not null check (delivery_status in ('sending', 'sent', 'failed')),
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists website_customer_request_alert_dispatches_user_idx
  on public.website_customer_request_alert_dispatches (user_id, created_at desc);

alter table public.website_customer_request_alert_dispatches enable row level security;
alter table public.website_customer_request_alert_dispatches force row level security;
revoke all on table public.website_customer_request_alert_dispatches from public, anon, authenticated;
grant all on table public.website_customer_request_alert_dispatches to service_role;

comment on table public.website_customer_request_alert_dispatches is
  'Private consent/delivery ledger for optional customer-approved WhatsApp summaries. It contains only account/request IDs, consent version and delivery timestamps/status; never stores customer contact fields, request notes or document data.';

commit;
