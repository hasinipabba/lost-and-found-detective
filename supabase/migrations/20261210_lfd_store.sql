create table if not exists public.lfd_store (
  id text primary key check (id = 'main'),
  revision bigint not null default 0 check (revision >= 0),
  document jsonb not null check (jsonb_typeof(document) = 'object')
);

alter table public.lfd_store enable row level security;
revoke all on table public.lfd_store from public, anon, authenticated;
grant select, insert, update on table public.lfd_store to service_role;
