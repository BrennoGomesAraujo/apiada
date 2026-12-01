-- Reactions are private per user; only aggregate counts are public.
create table if not exists apiada_private.community_comment_reactions (
 comment_id uuid not null references apiada_private.community_comments(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 emoji text not null check(emoji in ('👍','❤️','😂','😮','😢','🔥')),
 created_at timestamptz not null default now(), primary key(comment_id,user_id,emoji)
);
alter table apiada_private.community_comment_reactions enable row level security;
revoke all on apiada_private.community_comment_reactions from public,anon,authenticated;
grant select,insert,delete on apiada_private.community_comment_reactions to service_role;
create index if not exists community_comment_reactions_user on apiada_private.community_comment_reactions(user_id);
create or replace function public.community_reaction_summary(p_content_id uuid,p_user_id uuid default null) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(c.id,coalesce((select jsonb_agg(to_jsonb(x) order by x.emoji) from (select r.emoji,count(*)::integer as count,coalesce(bool_or(r.user_id=p_user_id),false) as mine from apiada_private.community_comment_reactions r where r.comment_id=c.id group by r.emoji)x),'[]'::jsonb)),'{}'::jsonb)
 from (select id from apiada_private.community_comments where content_id=p_content_id and status='approved' order by created_at desc,id limit 50)c
 where exists(select 1 from public.published_contents v where v.id=p_content_id and v.intensity='light' and cardinality(v.flags)=0)
$$;
create or replace function public.community_reaction_set(p_user_id uuid,p_comment_id uuid,p_emoji text,p_enabled boolean) returns jsonb language plpgsql security invoker set search_path='' as $$
 declare v_content uuid;begin
 if p_emoji is null or p_emoji not in ('👍','❤️','😂','😮','😢','🔥') or p_enabled is null then raise exception 'Invalid reaction' using errcode='22023';end if;
 select c.content_id into v_content from apiada_private.community_comments c join public.published_contents v on v.id=c.content_id where c.id=p_comment_id and c.status='approved' and v.intensity='light' and cardinality(v.flags)=0;
 if v_content is null then raise exception 'Comment unavailable' using errcode='P0002';end if;
 if p_enabled then insert into apiada_private.community_comment_reactions(comment_id,user_id,emoji) values(p_comment_id,p_user_id,p_emoji) on conflict do nothing;else delete from apiada_private.community_comment_reactions where comment_id=p_comment_id and user_id=p_user_id and emoji=p_emoji;end if;
 return coalesce((select jsonb_agg(to_jsonb(x) order by x.emoji) from (select r.emoji,count(*)::integer as count,bool_or(r.user_id=p_user_id) as mine from apiada_private.community_comment_reactions r where r.comment_id=p_comment_id group by r.emoji)x),'[]'::jsonb);
 end $$;
revoke all on function public.community_reaction_summary(uuid,uuid),public.community_reaction_set(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.community_reaction_summary(uuid,uuid),public.community_reaction_set(uuid,uuid,text,boolean) to service_role;
notify pgrst,'reload schema';
