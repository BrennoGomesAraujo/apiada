-- Already applied to apiada-db. Do not execute twice.
create table apiada_private.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check(char_length(trim(full_name)) between 2 and 100),
 username text not null unique check(username ~ '^[a-z0-9_]{3,24}$'),
 age smallint not null check(age between 13 and 120),
 locality text check(locality is null or char_length(locality)<=120),
 updated_at timestamptz not null default now()
);
alter table apiada_private.profiles enable row level security;
revoke all on apiada_private.profiles from public,anon,authenticated;
grant select,insert,update,delete on apiada_private.profiles to service_role;
create function apiada_private.capture_signup_profile() returns trigger language plpgsql security definer set search_path='' as $$
declare p jsonb:=new.raw_user_meta_data->'apiada_profile'; begin
 if p is not null and jsonb_typeof(p)='object' then
 insert into apiada_private.profiles(user_id,full_name,username,age,locality)
 values(new.id,trim(p->>'full_name'),lower(trim(p->>'username')),(p->>'age')::smallint,nullif(trim(p->>'locality'),''));
 end if; return new; end $$;
revoke all on function apiada_private.capture_signup_profile() from public,anon,authenticated;
create trigger apiada_capture_signup_profile after insert on auth.users for each row execute function apiada_private.capture_signup_profile();
create function public.profile_username_available(p_username text) returns boolean language sql stable security invoker set search_path='' as $$ select not exists(select 1 from apiada_private.profiles where username=p_username) $$;
create function public.account_profile(p_user_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select jsonb_build_object('full_name',full_name,'username',username,'age',age,'locality',locality) from apiada_private.profiles where user_id=p_user_id $$;
create function public.save_account_profile(p_user_id uuid,p_full_name text,p_username text,p_age integer,p_locality text default null) returns jsonb language plpgsql security invoker set search_path='' as $$begin
 insert into apiada_private.profiles(user_id,full_name,username,age,locality) values(p_user_id,trim(p_full_name),lower(trim(p_username)),p_age,nullif(trim(p_locality),''))
 on conflict(user_id) do update set full_name=excluded.full_name,username=excluded.username,age=excluded.age,locality=excluded.locality,updated_at=now();
 return public.account_profile(p_user_id);end $$;
revoke all on function public.profile_username_available(text),public.account_profile(uuid),public.save_account_profile(uuid,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.profile_username_available(text),public.account_profile(uuid),public.save_account_profile(uuid,text,text,integer,text) to service_role;
notify pgrst,'reload schema';
