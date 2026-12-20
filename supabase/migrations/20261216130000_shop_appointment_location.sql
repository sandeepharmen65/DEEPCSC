-- Permit the same consented, private map point on the new shop appointment form.
-- Existing home-visit location records remain valid and the customer RLS rules stay unchanged.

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
      and service in ('Home visit request', 'Shop appointment request'))
  );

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
     or new.service not in ('Home visit request', 'Shop appointment request') then
    raise exception 'A location can only be saved for a consented shop or home appointment.';
  end if;

  new.location_captured_at := pg_catalog.clock_timestamp();
  return new;
end
$function$;

comment on function private.prepare_customer_application_location() is
  'Stores a one-time location point only for a consented customer shop or home appointment.';
