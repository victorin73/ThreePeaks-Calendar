-- selected remains the canonical Going flag for existing clients.
-- NULL with selected=false means undecided. Registration is independent.
begin;
alter table public.race_selections
  add column if not exists rsvp_other text,
  add column if not exists registered boolean not null default false;

create or replace function public.calendar_normalize_rsvp()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Legacy clients only change selected. A new Going replaces any earlier answer.
  if new.selected then new.rsvp_other := null; end if;
  return new;
end;
$$;
drop trigger if exists calendar_normalize_rsvp on public.race_selections;
create trigger calendar_normalize_rsvp before insert or update on public.race_selections
for each row execute function public.calendar_normalize_rsvp();
alter table public.race_selections drop constraint if exists calendar_valid_rsvp;
alter table public.race_selections add constraint calendar_valid_rsvp
  check (rsvp_other is null or (selected is false and rsvp_other in ('interested','declined')));
notify pgrst, 'reload schema';
commit;
