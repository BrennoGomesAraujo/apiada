-- Login with a username as well as an e-mail (4.0.0-alpha.6). Additive.
-- Server-only: only service_role can call it, so a browser can never ask "which e-mail is @user".
create or replace function public.account_login_email(p_identifier text) returns text
language sql stable security invoker set search_path = ''
as $$
  select u.email::text
  from apiada_private.profiles p
  join auth.users u on u.id = p.user_id
  where p.username = lower(trim(p_identifier))
  limit 1
$$;
revoke all on function public.account_login_email(text) from public, anon, authenticated;
grant execute on function public.account_login_email(text) to service_role;

-- rollback:
--   drop function if exists public.account_login_email(text);
