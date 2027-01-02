begin;
-- Inherit the actual key type used by this installation.
create table public.competition_editors as
  select id as competition_id from public.competitions with no data;
alter table public.competition_editors
  add column editor uuid not null references auth.users(id) on delete cascade,
  add column assigned_by uuid not null references auth.users(id) on delete cascade,
  add column assigned_at timestamptz not null default now(),
  add column revision uuid,
  add column baseline jsonb,
  add column proposal text,
  add column submitted_at timestamptz,
  add primary key (competition_id,editor),
  add foreign key (competition_id) references public.competitions(id) on delete cascade;
alter table public.competition_editors enable row level security;
revoke all on public.competition_editors from public,anon,authenticated;

create function public.editorial_team(p_action text, p_race text default null,
  p_email text default null, p_editor uuid default null, p_revision uuid default null,
  p_base jsonb default null, p_text text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  is_admin boolean;
  race public.competitions%rowtype;
  entry public.competition_editors%rowtype;
  snapshot jsonb;
  target uuid;
begin
  if actor is null then raise exception 'Autentificare necesara'; end if;
  select exists(select from public.family_users where user_id=actor and role='admin') into is_admin;
  if not is_admin and exists(select from public.family_users where user_id=actor) then
    raise exception 'Acces editorial indisponibil';
  end if;
  if p_action='list' then
    return jsonb_build_object('admin',is_admin,'items',coalesce((
      select jsonb_agg(jsonb_build_object('race',e.competition_id::text,
        'editor',e.editor,'email',u.email,'revision',e.revision,'base',e.baseline,
        'text',e.proposal,'submitted',e.submitted_at) order by e.submitted_at desc nulls last,e.assigned_at)
      from public.competition_editors e join auth.users u on u.id=e.editor
      where is_admin or e.editor=actor),'[]'::jsonb));
  end if;
  if not is_admin and p_action is distinct from 'submit' then raise exception 'Acces ADMIN necesar'; end if;
  if not is_admin and not exists(select from public.competition_editors where editor=actor and competition_id::text=p_race) then
    raise exception 'Acces retras sau competitie neatribuita';
  end if;
  select * into race from public.competitions where id::text=p_race for update;
  if not found then raise exception 'Competitie indisponibila'; end if;
  snapshot:=jsonb_build_object('start_date',race.start_date,'end_date',race.end_date,'description',race.description);
  if p_action='assign' then
    select id into target from auth.users where lower(email)=lower(trim(p_email))
      and email_confirmed_at is not null and deleted_at is null;
    if target is null or exists(select from public.family_users where user_id=target) then
      raise exception 'Este necesar un cont extern existent cu email confirmat';
    end if;
    insert into public.competition_editors(competition_id,editor,assigned_by)
      values(race.id,target,actor) on conflict do nothing;
  elsif p_action='revoke' then
    delete from public.competition_editors where competition_id=race.id and editor=p_editor;
  elsif p_action='submit' and not is_admin then
    if p_text is null or length(trim(p_text))=0 or length(p_text)>12000 or
      p_text is not distinct from race.description or p_base is distinct from snapshot then
      raise exception 'Continut invalid sau competitie modificata. Reincarca pagina.';
    end if;
    update public.competition_editors set revision=gen_random_uuid(),baseline=snapshot,
      proposal=p_text,submitted_at=now() where competition_id=race.id and editor=actor and revision is null;
    if not found then raise exception 'Acces retras sau propunere deja trimisa'; end if;
  elsif p_action in ('approve','reject') then
    select * into entry from public.competition_editors where competition_id=race.id
      and editor=p_editor and revision=p_revision for update;
    if not found then raise exception 'Propunerea nu mai este activa'; end if;
    if p_action='approve' then
      if entry.baseline is distinct from snapshot then raise exception 'Competitia s-a schimbat. Respinge si solicita o propunere noua.'; end if;
      update public.competitions set description=entry.proposal where id=race.id;
    end if;
    update public.competition_editors set revision=null,baseline=null,proposal=null,submitted_at=null
      where competition_id=race.id and editor=p_editor;
  else raise exception 'Operatie indisponibila';
  end if;
  return '{}'::jsonb;
end;
$$;
revoke all on function public.editorial_team(text,text,text,uuid,uuid,jsonb,text) from public,anon;
grant execute on function public.editorial_team(text,text,text,uuid,uuid,jsonb,text) to authenticated;
commit;
