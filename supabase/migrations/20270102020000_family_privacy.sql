begin;
-- Keep existing membership, identifiers and replies. No public sign-up trigger.
alter table public.family_users add column if not exists display_name text;
alter table public.family_users enable row level security;
alter table public.race_selections enable row level security;
alter table public.competitions enable row level security;

revoke all on public.family_users,public.race_selections from public,anon,authenticated;
grant select(user_id,member_id,role) on public.family_users to authenticated;
grant select,insert,update on public.race_selections to authenticated;
revoke insert,update,delete,truncate,references,trigger on public.competitions from public,anon;
revoke truncate,references,trigger on public.competitions from authenticated;

create policy profile_self on public.family_users for select to authenticated
  using (user_id=auth.uid());
create policy profile_boundary on public.family_users as restrictive for select to public
  using (user_id=auth.uid());
create policy profile_no_insert on public.family_users as restrictive for insert to public with check(false);
create policy profile_no_update on public.family_users as restrictive for update to public using(false);
create policy profile_no_delete on public.family_users as restrictive for delete to public using(false);

-- Authorize from the linked profile, never from client metadata.
create function public.calendar_access(p_member text, p_action text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
   select from public.family_users f where f.user_id=auth.uid() and
   (f.role='admin' or (f.role='member' and
     (p_action='read' or (p_action='reply' and f.member_id::text=p_member))))
 );
$$;
revoke all on function public.calendar_access(text,text) from public;
grant execute on function public.calendar_access(text,text) to anon,authenticated;

-- Restrictive policies also constrain legacy permissive policies.
create policy family_read on public.race_selections for select to authenticated using(public.calendar_access(null,'read'));
create policy family_read_boundary on public.race_selections as restrictive for select to public
  using (public.calendar_access(null,'read'));
create policy family_insert on public.race_selections for insert to authenticated with check(public.calendar_access(member_id::text,'reply'));
create policy family_insert_boundary on public.race_selections as restrictive for insert to public
  with check(public.calendar_access(member_id::text,'reply'));
create policy family_update on public.race_selections for update to authenticated using(public.calendar_access(member_id::text,'reply'));
create policy family_update_boundary on public.race_selections as restrictive for update to public
  using(public.calendar_access(member_id::text,'reply'))
  with check(public.calendar_access(member_id::text,'reply'));
create policy family_delete_boundary on public.race_selections as restrictive for delete to public
  using(public.calendar_access(null,'admin'));

-- Keep existing competition SELECT rules. Do not make additional rows public.
create policy competition_insert_boundary on public.competitions as restrictive for insert to public
  with check(public.calendar_access(null,'admin'));
create policy competition_update_boundary on public.competitions as restrictive for update to public
  using(public.calendar_access(null,'admin')) with check(public.calendar_access(null,'admin'));
create policy competition_delete_boundary on public.competitions as restrictive for delete to public
  using(public.calendar_access(null,'admin'));

-- Preserve the existing roster order if the display names migration is installed.
do $setup$
begin
 if to_regprocedure('public.calendar_family_members()') is null then
   execute $create$
     create function public.calendar_family_members()
     returns table(member_id text,display_name text)
     language sql stable security definer set search_path='' as $body$
       select f.member_id::text,coalesce(nullif(btrim(f.display_name),''),initcap(f.member_id::text))
       from public.family_users f where f.role in ('admin','member')
         and public.calendar_access(null,'read')
       order by f.role,f.member_id::text
     $body$
   $create$;
 end if;
end $setup$;
revoke all on function public.calendar_family_members() from public,anon;
grant execute on function public.calendar_family_members() to authenticated;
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

revoke all on function public.calendar_set_display_name(text) from public,anon;
grant execute on function public.calendar_set_display_name(text) to authenticated;
commit;
