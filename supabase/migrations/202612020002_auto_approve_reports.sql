-- 4.0.0-alpha.9: texts and comments go live immediately; a report is what sends them to review.
-- Replaces three functions and adds one. No table changes. Rollback notes at the end.

-- 1) Community texts are approved on submission (every signed-in user, not only staff).
create or replace function public.user_submit_content(p_user_id uuid, p_type text, p_category text, p_content text default null, p_setup text default null, p_punchline text default null, p_intensity text default 'light', p_author_name text default null, p_source text default null)
returns uuid language plpgsql set search_path = '' as $$
declare v_id uuid; v_format text;
begin
  select format into v_format from public.content_types where slug = p_type and is_active;
  if not found or not exists(select 1 from public.categories where slug = p_category and is_active) then
    raise exception 'Invalid category or type' using errcode = '22023';
  end if;
  insert into public.contents(contributor_id, type, format, category, content, setup, punchline, intensity, author_name, source, license, status, reviewed_by, reviewed_at)
  values (p_user_id, p_type, v_format, p_category, p_content, p_setup, p_punchline, p_intensity, p_author_name, p_source, 'community-authorized', 'approved', p_user_id, now())
  returning id into v_id;
  insert into apiada_private.moderation_logs(content_id, moderator_id, action, new_status, reason)
  values (v_id, p_user_id, 'auto_approve', 'approved', 'Published on submission; reviewed only if reported');
  return v_id;
end $$;

-- 2) Comments are visible immediately.
create or replace function public.community_comment_add(p_user_id uuid, p_content_id uuid, p_body text)
returns jsonb language plpgsql set search_path = '' as $$
declare v uuid;
begin
  if not exists(select 1 from public.published_contents where id = p_content_id and intensity = 'light' and cardinality(flags) = 0) then
    raise exception 'Content unavailable' using errcode = 'P0002';
  end if;
  if p_body ~* '(https?://|www\.)' then raise exception 'Links not allowed' using errcode = '22023'; end if;
  insert into apiada_private.community_comments(user_id, content_id, body, status)
  values (p_user_id, p_content_id, trim(p_body), 'approved') returning id into v;
  return jsonb_build_object('id', v, 'status', 'approved');
end $$;

-- 3) A report on a community text sends it back to the review queue (seed content is only flagged).
create or replace function public.report_content(p_content_id uuid, p_reason text, p_details text default null)
returns uuid language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  if not exists(select 1 from public.published_contents where id = p_content_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into apiada_private.reports(content_id, reason, details) values (p_content_id, p_reason, p_details) returning id into v_id;
  update public.contents set status = 'pending' where id = p_content_id and status = 'approved' and contributor_id is not null;
  if found then
    insert into apiada_private.moderation_logs(content_id, moderator_id, action, new_status, reason)
    values (p_content_id, null, 'report_hold', 'pending', 'Held for review after a report (' || p_reason || ')');
  end if;
  return v_id;
end $$;

-- 4) Reporting a comment puts it back in the review queue. Server-only (service_role), called with the signed-in user's id.
create or replace function public.community_comment_report(p_user_id uuid, p_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
begin
  if p_user_id is null then raise exception 'Forbidden' using errcode = '42501'; end if;
  update apiada_private.community_comments set status = 'pending' where id = p_id and status = 'approved' and user_id <> p_user_id;
  if not found then raise exception 'Not found' using errcode = 'P0002'; end if;
  return jsonb_build_object('status', 'pending');
end $$;
revoke all on function public.community_comment_report(uuid, uuid) from public, anon, authenticated;
grant execute on function public.community_comment_report(uuid, uuid) to service_role;

-- rollback: re-create user_submit_content / community_comment_add / report_content from 202611300001 and
-- 202612010001, then: drop function if exists public.community_comment_report(uuid, uuid);
