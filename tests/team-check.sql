set role authenticated;
do $$
declare
  admin_id uuid:=lpad('1',32,'0')::uuid;
  child_id uuid:=lpad('2',32,'0')::uuid;
  editor_id uuid:=lpad('3',32,'0')::uuid;
  other_id uuid:=lpad('4',32,'0')::uuid;
  base jsonb:='{"start_date":"2027-01-02","end_date":null,"description":"old"}';
  rev uuid;
begin
  assert not has_function_privilege('anon','public.editorial_team(text,text,text,uuid,uuid,jsonb,text)','execute');
  assert not has_table_privilege('public.competition_editors','select');
  perform set_config('test.actor',admin_id::text,true);
  perform public.editorial_team('assign','A','3@example.org');
  begin
    perform public.editorial_team('assign','A','2@example.org');
    assert false;
  exception when raise_exception then null; end;
  perform set_config('test.actor',child_id::text,true);
  begin
    perform public.editorial_team('list');
    assert false;
  exception when raise_exception then null; end;
  perform set_config('test.actor',other_id::text,true);
  assert public.editorial_team('list')->'items'='[]'::jsonb;
  perform set_config('test.actor',editor_id::text,true);
  assert jsonb_array_length(public.editorial_team('list')->'items')=1;
  begin
    perform public.editorial_team('assign','B','3@example.org');
    assert false;
  exception when raise_exception then null; end;
  begin
    perform public.editorial_team('submit','B',p_base=>base,p_text=>'bad');
    assert false;
  exception when raise_exception then null; end;
  perform public.editorial_team('submit','A',p_base=>base,p_text=>'new');
  rev:=(public.editorial_team('list')#>>'{items,0,revision}')::uuid;
  assert rev is not null;
  begin
    perform public.editorial_team('approve','A',null,editor_id,rev);
    assert false;
  exception when raise_exception then null; end;
  perform set_config('test.actor',admin_id::text,true);
  perform public.editorial_team('reject','A',null,editor_id,rev);
  perform set_config('test.actor',editor_id::text,true);
  perform public.editorial_team('submit','A',p_base=>base,p_text=>'approved');
  perform set_config('test.actor',admin_id::text,true);
  begin
    perform public.editorial_team('approve','A',null,editor_id,rev);
    assert false;
  exception when raise_exception then null; end;
  rev:=(public.editorial_team('list')#>>'{items,0,revision}')::uuid;
  perform public.editorial_team('approve','A',null,editor_id,rev);
  perform set_config('test.actor',editor_id::text,true);
  perform public.editorial_team('submit','A',p_base=>base||'{"description":"approved"}'::jsonb,p_text=>'obsolete');
end $$;
reset role;
do $$begin
  assert (select description from public.competitions where id='A')='approved';
  assert (select description from public.competitions where id='B')='old';
end $$;
update public.competitions set start_date='2027-01-03' where id='A';
set role authenticated;
do $$
declare editor_id uuid:=lpad('3',32,'0')::uuid;
begin
  perform set_config('test.actor',lpad('1',32,'0'),true);
  begin
    perform public.editorial_team('approve','A',null,editor_id,(public.editorial_team('list')#>>'{items,0,revision}')::uuid);
    assert false;
  exception when raise_exception then null; end;
  perform public.editorial_team('revoke','A',null,editor_id);
  perform set_config('test.actor',editor_id::text,true);
  assert public.editorial_team('list')->'items'='[]'::jsonb;
  begin
    perform public.editorial_team('submit','A',p_base=>'{"start_date":"2027-01-03","end_date":null,"description":"approved"}',p_text=>'bad');
    assert false;
  exception when raise_exception then null; end;
end $$;
reset role;
select 'team checks completed';
