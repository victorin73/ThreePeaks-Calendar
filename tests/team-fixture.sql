-- Disposable empty PostgreSQL only. Never run on Supabase.
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
create table public.family_users(user_id uuid, role text);
create table public.competitions(id text primary key,start_date date,end_date date,description text);
insert into auth.users select lpad(i::text,32,'0')::uuid,i||'@example.org',now(),null from generate_series(1,4) i;
insert into public.family_users values(lpad('1',32,'0')::uuid,'admin'),(lpad('2',32,'0')::uuid,'member');
insert into public.competitions values('A','2027-01-02',null,'old'),('B','2027-01-02',null,'old');
