create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists supabase_vault;
create table public.settings (
 id int primary key check(id=1), enabled boolean not null default true,
 clock text not null default '17:00' check(clock ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 empty boolean not null default true, changed timestamptz not null default now()
);
insert into public.settings(id) values (1);
create table public.contest_filters (
 id int primary key check(id=1), cf boolean not null default true, ac boolean not null default true,
 categories text[] not null default array['d2','d3','d4','edu','abc']
);
insert into public.contest_filters(id) values (1);
create table public.contests (
 platform text primary key, items jsonb not null, fetched timestamptz not null default now()
);
create table public.admins(id text primary key, login text not null, owner boolean not null default false);
insert into public.admins values ('75017033','WaliullahKawsar2',true);
create table public.notification_runs (
 id text primary key, created timestamptz not null default now(), actor text not null,
 kind text not null, status text not null, message text not null, error text, count int not null
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), created timestamptz not null default now(), actor text not null, action text not null
);
do $$
declare t text;
begin
 foreach t in array array['settings','contest_filters','contests','admins','notification_runs','audit_logs'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;

-- Wake the production endpoint only at warmup and delivery, including midnight rollover.
create schema if not exists private;
create function private.tick() returns void language plpgsql set search_path='' as $$
declare
 local_now timestamp := now() at time zone 'Asia/Dhaka';
 due timestamp;
 target text;
 token text;
begin
 select local_now::date + clock::time into due from public.settings where enabled;
 if due is null then return; end if;
 if due < local_now - interval '10 minutes' then due := due + interval '1 day'; end if;
 if local_now < due - interval '2 minutes' or local_now >= due + interval '10 minutes' then return; end if;
 if exists(select 1 from public.notification_runs where id='auto-'||due::date::text) then return; end if;
 select decrypted_secret into target from vault.decrypted_secrets where name='notifier_url';
 select decrypted_secret into token from vault.decrypted_secrets where name='notifier_secret';
 if target is not null and token is not null then
 perform net.http_post(url:=target||'/api/cron',headers:=jsonb_build_object('Authorization','Bearer '||token),body:='{}',timeout_milliseconds:=55000);
 end if;
end $$;
revoke all on function private.tick() from public;
select cron.schedule('contest-notifier','* * * * *','select private.tick()');
