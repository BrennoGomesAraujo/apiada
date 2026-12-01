-- 4.0.0-alpha.9: clicking Save on an already saved text removes it from every folder of that user.
-- Same function as before plus one 'unsave' branch. Rollback: re-create social_action from 202611300001_workspace.sql.
create or replace function public.social_action(p_user_id uuid, p_action text, p_content_id uuid default null, p_collection_id uuid default null, p_name text default null, p_stars integer default null, p_enabled boolean default true)
returns jsonb language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  if p_action in ('like','rate','save') and not exists(select 1 from public.published_contents where id = p_content_id) then raise exception 'Content not found' using errcode = 'P0002'; end if;
  if p_action = 'like' then
    if p_enabled then insert into apiada_private.social_likes(user_id, content_id) values (p_user_id, p_content_id) on conflict do nothing;
    else delete from apiada_private.social_likes where user_id = p_user_id and content_id = p_content_id; end if;
  elsif p_action = 'rate' then
    if p_stars is null or p_stars not between 1 and 5 then raise exception 'Invalid stars' using errcode = '22023'; end if;
    insert into apiada_private.social_ratings(user_id, content_id, stars) values (p_user_id, p_content_id, p_stars) on conflict (user_id, content_id) do update set stars = excluded.stars, updated_at = now();
  elsif p_action = 'create_collection' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('collection:' || p_user_id::text, 0));
    if (select count(*) from apiada_private.collections where user_id = p_user_id) >= 100 then raise exception 'Collection limit' using errcode = '22023'; end if;
    insert into apiada_private.collections(user_id, name) values (p_user_id, trim(p_name)) returning id into v_id;
    return jsonb_build_object('id', v_id);
  elsif p_action = 'unsave' then
    delete from apiada_private.collection_items i using apiada_private.collections f
      where f.id = i.collection_id and f.user_id = p_user_id and i.content_id = p_content_id;
  elsif p_action in ('save','delete_collection') then
    if not exists(select 1 from apiada_private.collections where id = p_collection_id and user_id = p_user_id) then raise exception 'Collection not found' using errcode = 'P0002'; end if;
    if p_action = 'delete_collection' then delete from apiada_private.collections where id = p_collection_id and user_id = p_user_id; return jsonb_build_object('deleted', true);
    elsif p_enabled then insert into apiada_private.collection_items(collection_id, content_id) values (p_collection_id, p_content_id) on conflict do nothing;
    else delete from apiada_private.collection_items where collection_id = p_collection_id and content_id = p_content_id; end if;
  else raise exception 'Invalid action' using errcode = '22023';
  end if;
  return public.social_summary(array[p_content_id], p_user_id);
end $$;
