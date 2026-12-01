-- Additive, compatible with 3.3.1. All data is server-mediated.
create table if not exists apiada_private.community_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 dark_opt_in_at timestamptz,
 updated_at timestamptz not null default now()
);
create table if not exists apiada_private.community_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (char_length(display_name) between 2 and 40),
 bio text not null default '' check (char_length(bio)<=160),
 is_public boolean not null default false
);
create table if not exists apiada_private.community_follows (
 follower_id uuid not null references auth.users(id) on delete cascade,
 followee_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(follower_id,followee_id), check(follower_id<>followee_id)
);
create table if not exists apiada_private.community_authorships (
 content_id uuid primary key references public.contents(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade
);
create table if not exists apiada_private.community_comments (
 id uuid primary key default gen_random_uuid(), content_id uuid not null references public.contents(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(trim(body)) between 1 and 280),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists community_comments_content on apiada_private.community_comments(content_id,status,created_at);
create index if not exists community_follows_followee on apiada_private.community_follows(followee_id);
do $$ declare t text; begin foreach t in array array['community_preferences','community_profiles','community_follows','community_authorships','community_comments'] loop execute format('alter table apiada_private.%I enable row level security',t); execute format('revoke all on apiada_private.%I from public,anon,authenticated',t);execute format('grant select,insert,update,delete on apiada_private.%I to service_role',t);end loop;end $$;
create or replace function public.community_mode(p_user_id uuid,p_enable boolean default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare adult boolean; opted boolean;begin
 select exists(select 1 from apiada_private.profiles where user_id=p_user_id and age>=18) and exists(select 1 from auth.users where id=p_user_id and email_confirmed_at is not null) into adult;
 if p_enable is true and not adult then raise exception 'Adult profile required' using errcode='42501';end if;
 if p_enable is not null then insert into apiada_private.community_preferences(user_id,dark_opt_in_at) values(p_user_id,case when p_enable then now() end) on conflict(user_id) do update set dark_opt_in_at=excluded.dark_opt_in_at,updated_at=now();end if;
 select exists(select 1 from apiada_private.community_preferences where user_id=p_user_id and dark_opt_in_at is not null) into opted;
 return jsonb_build_object('eligible',adult,'allowed',adult and opted);end $$;
create or replace function public.community_profile_save(p_user_id uuid,p_display text,p_bio text,p_public boolean) returns jsonb language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from apiada_private.profiles where user_id=p_user_id) then raise exception 'Complete private profile first' using errcode='22023';end if;
 insert into apiada_private.community_profiles(user_id,display_name,bio,is_public) values(p_user_id,trim(p_display),coalesce(trim(p_bio),''),p_public) on conflict(user_id) do update set display_name=excluded.display_name,bio=excluded.bio,is_public=excluded.is_public;
 return jsonb_build_object('saved',true);end $$;
create or replace function public.community_profile_self(p_user_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$select coalesce((select jsonb_build_object('username',p.username,'display_name',c.display_name,'bio',c.bio,'is_public',c.is_public) from apiada_private.community_profiles c join apiada_private.profiles p using(user_id) where c.user_id=p_user_id),'{}'::jsonb)$$;
create or replace function public.community_people(p_user_id uuid default null,p_search text default null) returns jsonb language sql stable security invoker set search_path='' as $$select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select p.username,c.display_name,c.bio,(select count(*) from apiada_private.community_follows f where f.followee_id=c.user_id) followers,exists(select 1 from apiada_private.community_follows f where f.follower_id=p_user_id and f.followee_id=c.user_id) following from apiada_private.community_profiles c join apiada_private.profiles p using(user_id) where c.is_public and (p_search is null or p.username ilike '%'||p_search||'%' or c.display_name ilike '%'||p_search||'%') order by p.username limit 50)x$$;
create or replace function public.community_follow(p_user_id uuid,p_username text,p_enabled boolean) returns jsonb language plpgsql security invoker set search_path='' as $$declare v uuid;begin
 select c.user_id into v from apiada_private.community_profiles c join apiada_private.profiles p using(user_id) where p.username=p_username and c.is_public;
 if v is null or v=p_user_id then raise exception 'Profile unavailable' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('follow:'||p_user_id::text,0));
 if p_enabled then if (select count(*) from apiada_private.community_follows where follower_id=p_user_id)>=2000 then raise exception 'Follow limit' using errcode='22023';end if;insert into apiada_private.community_follows(follower_id,followee_id) values(p_user_id,v) on conflict do nothing;else delete from apiada_private.community_follows where follower_id=p_user_id and followee_id=v;end if;
 return jsonb_build_object('following',p_enabled);end $$;
create or replace function public.community_attribute(p_user_id uuid,p_content_id uuid) returns boolean language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from apiada_private.community_profiles where user_id=p_user_id and is_public) or not exists(select 1 from public.contents where id=p_content_id and contributor_id=p_user_id) then return false;end if;
 insert into apiada_private.community_authorships(content_id,user_id) values(p_content_id,p_user_id) on conflict do nothing;return true;end $$;
create or replace function public.community_following(p_user_id uuid,p_page integer default 1) returns jsonb language sql stable security invoker set search_path='' as $$select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select v.* from public.published_contents v join apiada_private.community_authorships c on c.content_id=v.id join apiada_private.community_follows f on f.followee_id=c.user_id join apiada_private.community_profiles p on p.user_id=f.followee_id and p.is_public where f.follower_id=p_user_id and v.intensity='light' and cardinality(v.flags)=0 order by v.published_at desc,v.id limit 12 offset greatest(0,least(p_page,1000)-1)*12)x$$;
create or replace function public.community_comments_read(p_content_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select c.id,c.body,c.created_at,case when p.is_public then p.display_name else 'Membro Apiada' end author from apiada_private.community_comments c left join apiada_private.community_profiles p on p.user_id=c.user_id where c.content_id=p_content_id and c.status='approved' and exists(select 1 from public.published_contents v where v.id=p_content_id and v.intensity='light' and cardinality(v.flags)=0) order by c.created_at desc limit 50)x$$;
create or replace function public.community_comment_add(p_user_id uuid,p_content_id uuid,p_body text) returns jsonb language plpgsql security invoker set search_path='' as $$declare v uuid;begin
 if not exists(select 1 from public.published_contents where id=p_content_id and intensity='light' and cardinality(flags)=0) then raise exception 'Content unavailable' using errcode='P0002';end if;
 if p_body ~* '(https?://|www\.)' then raise exception 'Links not allowed' using errcode='22023';end if;
 insert into apiada_private.community_comments(user_id,content_id,body) values(p_user_id,p_content_id,trim(p_body)) returning id into v;return jsonb_build_object('id',v,'status','pending');end $$;
create or replace function public.community_comments_queue(p_actor uuid) returns jsonb language plpgsql security invoker set search_path='' as $$begin
 if public.apiada_role(p_actor) is null then raise exception 'Forbidden' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(x)) from (select id,content_id,body,created_at from apiada_private.community_comments where status='pending' order by created_at limit 50)x),'[]'::jsonb);end $$;
create or replace function public.community_comment_review(p_actor uuid,p_id uuid,p_status text) returns jsonb language plpgsql security invoker set search_path='' as $$begin
 if public.apiada_role(p_actor) is null then raise exception 'Forbidden' using errcode='42501';end if;
 if p_status not in ('approved','rejected') then raise exception 'Invalid status' using errcode='22023';end if;
 update apiada_private.community_comments set status=p_status where id=p_id and status='pending';if not found then raise exception 'Not found' using errcode='P0002';end if;return jsonb_build_object('status',p_status);end $$;
do $$ declare r record;begin for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('community_mode','community_profile_save','community_profile_self','community_people','community_follow','community_attribute','community_following','community_comments_read','community_comment_add','community_comments_queue','community_comment_review') loop execute format('revoke all on function %s from public,anon,authenticated',r.sig);execute format('grant execute on function %s to service_role',r.sig);end loop;end $$;
notify pgrst,'reload schema';
