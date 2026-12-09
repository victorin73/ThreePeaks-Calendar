begin;

alter table public.competitions add column if not exists source_id text;

create unique index if not exists competitions_frc_source_id_unique
  on public.competitions (source_id)
  where source = 'frc' and source_id is not null;

commit;
