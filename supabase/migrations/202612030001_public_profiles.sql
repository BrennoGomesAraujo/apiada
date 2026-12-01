-- 4.0.0-alpha.11: public profile page (/u/:username) and "is_self" in the people list,
-- Posts = published light texts the person contributed (contents.contributor_id) or claimed (community_authorships).
-- so the UI never offers "Seguir" on your own card (community_follow rejects self-follow with 22023).

create or replace function public.community_people(p_user_id uuid default null, p_search text default null)
returns jsonb language sql stable set search_path to '' as $$
select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (
 select p.username,c.display_name,c.bio,
  (select count(*) from apiada_private.community_follows f where f.followee_id=c.user_id) followers,
  (select count(*) from public.published_contents v where v.id in (select k.id from public.contents k where k.contributor_id=c.user_id union select a.content_id from apiada_private.community_authorships a where a.user_id=c.user_id) and v.intensity='light' and cardinality(v.flags)=0) posts,
  exists(select 1 from apiada_private.community_follows f where f.follower_id=p_user_id and f.followee_id=c.user_id) following,
  (c.user_id=p_user_id) is_self
 from apiada_private.community_profiles c join apiada_private.profiles p using(user_id)
 where c.is_public and (p_search is null or p.username ilike '%'||p_search||'%' or c.display_name ilike '%'||p_search||'%')
 order by (c.user_id=p_user_id) desc, followers desc, p.username limit 50)x $$;

create or replace function public.community_profile_public(p_user_id uuid, p_username text, p_page integer default 1)
returns jsonb language sql stable set search_path to '' as $$
with prof as (
 select c.user_id,p.username,c.display_name,c.bio
 from apiada_private.community_profiles c join apiada_private.profiles p using(user_id)
 where p.username=lower(p_username) and (c.is_public or c.user_id=p_user_id))
select case when not exists(select 1 from prof) then null else (
 select jsonb_build_object(
  'username',prof.username,'display_name',prof.display_name,'bio',prof.bio,
  'followers',(select count(*) from apiada_private.community_follows f where f.followee_id=prof.user_id),
  'following_count',(select count(*) from apiada_private.community_follows f where f.follower_id=prof.user_id),
  'posts',(select count(*) from public.published_contents v where v.id in (select k.id from public.contents k where k.contributor_id=prof.user_id union select a.content_id from apiada_private.community_authorships a where a.user_id=prof.user_id) and v.intensity='light' and cardinality(v.flags)=0),
  'following',exists(select 1 from apiada_private.community_follows f where f.follower_id=p_user_id and f.followee_id=prof.user_id),
  'is_self',prof.user_id is not distinct from p_user_id,
  'items',coalesce((select jsonb_agg(to_jsonb(x)) from (
    select v.* from public.published_contents v
    where v.id in (select k.id from public.contents k where k.contributor_id=prof.user_id union select a.content_id from apiada_private.community_authorships a where a.user_id=prof.user_id) and v.intensity='light' and cardinality(v.flags)=0
    order by v.published_at desc,v.id limit 24 offset greatest(0,least(p_page,500)-1)*24)x),'[]'::jsonb))
 from prof) end $$;

revoke all on function public.community_profile_public(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.community_profile_public(uuid,text,integer) to service_role;
revoke all on function public.community_people(uuid,text) from public,anon,authenticated;
grant execute on function public.community_people(uuid,text) to service_role;
