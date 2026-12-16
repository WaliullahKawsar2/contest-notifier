create table private.notifier_keys (digest text primary key);
revoke all on private.notifier_keys from public, anon, authenticated;
create function private.is_notifier() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.notifier_keys where digest=encode(sha256(convert_to(current_setting('request.headers',true)::json->>'x-notifier-key','UTF8')),'hex'))
$$;
revoke all on function private.is_notifier() from public;
grant execute on function private.is_notifier() to anon;
do $$
declare t text;
begin
 foreach t in array array['settings','contest_filters','contests','admins','notification_runs','audit_logs'] loop
 execute format('grant select, insert, update, delete on public.%I to anon',t);
 execute format('create policy server_access on public.%I for all to anon using ((select private.is_notifier())) with check ((select private.is_notifier()))',t);
 end loop;
end $$;
