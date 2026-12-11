begin;
create table if not exists public.lfd_agent_logs (
  id text primary key,
  timestamp timestamptz not null,
  agent text not null,
  message text not null
);
alter table public.lfd_agent_logs enable row level security;
revoke all on table public.lfd_agent_logs from public, anon, authenticated;
grant select, insert on table public.lfd_agent_logs to service_role;
create index if not exists lfd_agent_logs_timestamp_idx on public.lfd_agent_logs (timestamp desc);

insert into public.lfd_agent_logs (id, timestamp, agent, message)
select entry.id, entry.timestamp, entry.agent, entry.message
from public.lfd_store as store
cross join lateral jsonb_to_recordset(coalesce(store.document->'logs', '[]'::jsonb))
  as entry(id text, timestamp timestamptz, agent text, message text)
on conflict (id) do nothing;

create or replace function public.lfd_trim_agent_logs() returns trigger
language plpgsql security definer set search_path = pg_catalog
as $$
begin
  delete from public.lfd_agent_logs where id in (
    select id from public.lfd_agent_logs order by timestamp desc, id desc offset 250
  );
  return null;
end;
$$;
revoke all on function public.lfd_trim_agent_logs() from public, anon, authenticated;
drop trigger if exists lfd_agent_logs_trim on public.lfd_agent_logs;
create trigger lfd_agent_logs_trim after insert on public.lfd_agent_logs
for each statement execute function public.lfd_trim_agent_logs();
commit;
