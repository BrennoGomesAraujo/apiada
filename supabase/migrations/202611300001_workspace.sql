-- Additive upgrade from Apiada 1.0. Already applied to the existing hosted apiada-db.
alter table public.contents add column if not exists contributor_id uuid references auth.users(id) on delete set null;
create index if not exists contents_contributor_idx on public.contents(contributor_id,created_at desc);
create table if not exists apiada_private.api_keys (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 1 and 60), prefix text not null,
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'), created_at timestamptz not null default now(), last_used_at timestamptz, revoked_at timestamptz
);
create index if not exists api_keys_owner_idx on apiada_private.api_keys(user_id,created_at desc);
alter table apiada_private.api_keys enable row level security;
revoke all on apiada_private.api_keys from public,anon,authenticated;
grant select,insert,update,delete on apiada_private.api_keys to service_role;
create or replace function public.user_keys(p_user_id uuid) returns table(id uuid,name text,prefix text,created_at timestamptz,last_used_at timestamptz,revoked_at timestamptz) language sql stable security invoker set search_path='' as $$
 select k.id,k.name,k.prefix,k.created_at,k.last_used_at,k.revoked_at from apiada_private.api_keys k where k.user_id=p_user_id order by k.created_at desc limit 100
$$;
create or replace function public.create_user_key(p_user_id uuid,p_name text,p_prefix text,p_hash text) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid; begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apiada:key:'||p_user_id::text,0));
 if (select count(*) from apiada_private.api_keys where user_id=p_user_id and revoked_at is null)>=5 then raise exception 'Key limit' using errcode='22023'; end if;
 insert into apiada_private.api_keys(user_id,name,prefix,token_hash) values(p_user_id,p_name,p_prefix,p_hash) returning id into v_id;return v_id;end $$;
create or replace function public.revoke_user_key(p_user_id uuid,p_key_id uuid) returns boolean language plpgsql security invoker set search_path='' as $$
begin update apiada_private.api_keys set revoked_at=now() where id=p_key_id and user_id=p_user_id and revoked_at is null; return found; end $$;
create or replace function public.authenticate_api_key(p_hash text) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid; begin
 select id into v_id from apiada_private.api_keys where token_hash=p_hash and revoked_at is null;
 if v_id is not null then update apiada_private.api_keys set last_used_at=now() where id=v_id and (last_used_at is null or last_used_at<now()-interval '1 minute'); end if;
 return v_id; end $$;
create or replace function public.user_submit_content(p_user_id uuid,p_type text,p_category text,p_content text default null,p_setup text default null,p_punchline text default null,p_intensity text default 'light',p_author_name text default null,p_source text default null) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;v_format text; begin
 select format into v_format from public.content_types where slug=p_type and is_active;
 if not found or not exists(select 1 from public.categories where slug=p_category and is_active) then raise exception 'Invalid category or type' using errcode='22023';end if;
 insert into public.contents(contributor_id,type,format,category,content,setup,punchline,intensity,author_name,source,license,status) values(p_user_id,p_type,v_format,p_category,p_content,p_setup,p_punchline,p_intensity,p_author_name,p_source,'community-authorized','pending') returning id into v_id;return v_id;end $$;
create or replace function public.user_submissions(p_user_id uuid,p_page integer default 1) returns table(id uuid,type text,category text,content text,setup text,punchline text,status text,created_at timestamptz) language sql stable security invoker set search_path='' as $$
 select c.id,c.type,c.category,c.content,c.setup,c.punchline,c.status,c.created_at from public.contents c where c.contributor_id=p_user_id order by c.created_at desc,c.id limit 50 offset greatest(0,least(p_page,1000)-1)*50
$$;
do $$ declare r record;begin for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('user_keys','create_user_key','revoke_user_key','authenticate_api_key','user_submit_content','user_submissions') loop execute format('revoke all on function %s from public,anon,authenticated',r.sig);execute format('grant execute on function %s to service_role',r.sig);end loop;end $$;
notify pgrst,'reload schema';
