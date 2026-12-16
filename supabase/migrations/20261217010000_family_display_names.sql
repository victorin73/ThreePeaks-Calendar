begin;

alter table public.family_users add column if not exists display_name text;

create or replace function public.calendar_family_members()
returns table (member_id text, display_name text)
language sql stable security definer
set search_path = ''
as $$
  select f.member_id::text,
    coalesce(nullif(btrim(f.display_name), ''), initcap(f.member_id::text))
  from public.family_users f
  where f.role in ('member', 'admin')
    and exists (
      select 1 from public.family_users caller
      where caller.user_id = auth.uid() and caller.role in ('member', 'admin')
    )
  order by case f.member_id::text
    when 'vic' then 1 when 'cata' then 2 when 'mihai' then 3 when 'ana' then 4 else 5
  end, f.member_id::text;
$$;

create or replace function public.calendar_set_display_name(new_name text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if new_name is null or char_length(btrim(new_name)) not between 1 and 32
     or new_name ~ '[[:cntrl:]]' then
    raise exception 'Numele afisat trebuie sa aiba intre 1 si 32 de caractere.';
  end if;
  update public.family_users as f
  set display_name = btrim(new_name)
  where f.user_id = auth.uid() and f.role in ('member', 'admin');
  if not found then
    raise exception 'Cont neautorizat.';
  end if;
end;
$$;

revoke all on function public.calendar_family_members() from public, anon;
revoke all on function public.calendar_set_display_name(text) from public, anon;
grant execute on function public.calendar_family_members() to authenticated;
grant execute on function public.calendar_set_display_name(text) to authenticated;

commit;
