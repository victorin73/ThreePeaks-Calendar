-- Only after team-fixture.sql on a disposable empty PostgreSQL instance.
grant usage on schema auth to authenticated,anon;
alter table public.family_users add column member_id text;
update public.family_users set member_id=case role when 'admin' then 'parent' else 'child' end;
create table public.race_selections(race_id text, member_id text,selected boolean,primary key(race_id,member_id));
insert into public.race_selections values('A','parent',true),('A','child',false);
grant all on public.race_selections,public.family_users,public.competitions to anon,authenticated;
create policy legacy_open on public.race_selections using(true) with check(true);
create policy legacy_open on public.family_users using(true) with check(true);
create policy legacy_open on public.competitions using(true) with check(true);
