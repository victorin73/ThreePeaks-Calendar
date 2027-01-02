set role anon;
do $$
begin
  assert (select count(*)=2 from public.competitions), 'check 4';
  assert not has_table_privilege('public.race_selections','select'), 'check 5';
  assert not has_any_column_privilege('public.family_users','select'), 'check 6';
  assert not has_function_privilege('public.calendar_family_members()','execute'), 'check 7';
end $$;
reset role;
set role authenticated;
do $$
begin
  perform set_config('test.actor',lpad('3',32,'0'),true);
  assert row_security_active('public.family_users') and row_security_active('public.race_selections'), 'RLS must be active';
  assert (select count(*)=2 from public.competitions), 'check 14';
  assert (select count(member_id)=0 from public.family_users), 'check 15';
  assert (select count(*)=0 from public.calendar_family_members()), 'check 16';
  assert (select count(*)=0 from public.race_selections), 'check 17';
  assert not has_table_privilege('public.family_users','update'), 'check 18';
  update public.competitions set description='invalid';
  assert not found, 'check 20';
  begin
    insert into public.race_selections values('B','child',true);
    assert false, 'check 23';
  exception when insufficient_privilege then null; end;
  perform set_config('test.actor',lpad('2',32,'0'),true);
  assert (select count(member_id)=1 from public.family_users), 'check 26';
  assert (select count(*)=2 from public.calendar_family_members()), 'check 27';
  assert (select count(*)=2 from public.race_selections), 'check 28';
  update public.race_selections set selected=false where member_id='parent';
  assert not found, 'check 30';
  begin
    update public.race_selections set member_id='other' where member_id='child';
    assert false, 'check 33';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.race_selections values('A','parent',false)
      on conflict (race_id,member_id) do update set selected=false;
    assert false, 'check 38';
  exception when insufficient_privilege then null; end;
  insert into public.race_selections values('A','child',true)
    on conflict (race_id,member_id) do update set selected=excluded.selected;
  assert (select bool_and(selected) from public.race_selections), 'check 42';
  perform public.calendar_set_display_name('Test');
  assert (select display_name='Test' from public.calendar_family_members() where member_id='child'), 'check 44';
  update public.competitions set description='invalid';
  assert not found, 'check 46';
  perform set_config('test.actor',lpad('1',32,'0'),true);
  update public.race_selections set selected=false where member_id='child';
  assert found, 'check 49';
  update public.competitions set description='admin' where id='B';
  assert found, 'check 51';
end $$;
reset role;
select 'privacy checks completed';
