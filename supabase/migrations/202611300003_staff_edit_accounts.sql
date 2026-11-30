-- Already applied to apiada-db. For fresh environments, apply only after previous schemas.
create function public.staff_edit(p_actor uuid,p_id uuid,p_type text,p_category text,p_intensity text,p_content text,p_setup text,p_punchline text,p_author text,p_source text,p_reason text) returns uuid language plpgsql security invoker set search_path='' as $$
declare f text; old_row public.contents%rowtype;
begin
 if public.apiada_role(p_actor) is null then raise exception 'Forbidden' using errcode='42501'; end if;
 if nullif(trim(p_reason),'') is null or char_length(p_reason)>1000 then raise exception 'Reason required' using errcode='22023'; end if;
 select format into f from public.content_types where slug=p_type and is_active;
 if not found or not exists(select 1 from public.categories where slug=p_category and is_active) then raise exception 'Invalid type/category' using errcode='22023';end if;
 select * into old_row from public.contents where id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002';end if;
 if old_row.type<>p_type then delete from public.daily_features where content_id=p_id;end if;
 update public.contents set type=p_type,format=f,category=p_category,intensity=p_intensity,content=case when f='single' then p_content end,setup=case when f='question_answer' then p_setup end,punchline=case when f='question_answer' then p_punchline end,author_name=p_author,source=p_source,reviewed_by=p_actor,reviewed_at=now() where id=p_id;
 insert into apiada_private.moderation_logs(content_id,moderator_id,action,old_status,new_status,reason) values(p_id,p_actor,'edit',old_row.status,old_row.status,p_reason);return p_id;
end $$;
create function public.staff_accounts(p_actor uuid,p_page integer default 1,p_search text default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_role text:=public.apiada_role(p_actor); result jsonb;begin
 if v_role is null then raise exception 'Forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from
 (select u.id,case when v_role='admin' then u.email end email,p.username,u.email_confirmed_at is not null confirmed,coalesce(public.apiada_role(u.id),'member') role,
 (select count(*) from public.contents c where c.contributor_id=u.id) contributions
 from auth.users u left join apiada_private.profiles p on p.user_id=u.id
 where nullif(trim(p_search),'') is null or p.username ilike '%'||p_search||'%' or (v_role='admin' and u.email ilike '%'||p_search||'%')
 order by u.id limit 30 offset greatest(0,least(p_page,10000)-1)*30) x;
 return result;end $$;
revoke all on function public.staff_edit(uuid,uuid,text,text,text,text,text,text,text,text,text),public.staff_accounts(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.staff_edit(uuid,uuid,text,text,text,text,text,text,text,text,text),public.staff_accounts(uuid,integer,text) to service_role;
notify pgrst,'reload schema';
