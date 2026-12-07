-- HAVI Solution DDP City — Supabase schema (run once in Supabase SQL Editor)
-- One document table + a lease function. The game replays an action log, so every phone and PC shows the same city.

create table if not exists public.ddp_docs (
  path        text primary key,          -- e.g. acts/00017965... , snap/head , snap/p0
  col         text not null,             -- collection: acts | snap | meta
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);
create index if not exists ddp_docs_col_idx on public.ddp_docs (col, path);

create table if not exists public.ddp_leases (
  path   text primary key,
  holder text not null,
  until  timestamptz not null
);

-- Atomic "set if not busy" lease used to seed the city and to compact old actions.
create or replace function public.ddp_acquire(p_path text, p_holder text, p_ttl_ms int)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  insert into ddp_leases(path, holder, until) values (p_path, p_holder, now() + make_interval(secs => greatest(1000, least(p_ttl_ms, 600000)) / 1000.0))
  on conflict (path) do update set holder = excluded.holder, until = excluded.until
    where ddp_leases.until < now() or ddp_leases.holder = excluded.holder
  returning true into ok;
  return coalesce(ok, false);
end $$;

-- Row Level Security: the game has its own username/password login, so the browser key may read and write game documents only.
alter table public.ddp_docs enable row level security;
alter table public.ddp_leases enable row level security;
drop policy if exists ddp_docs_rw on public.ddp_docs;
create policy ddp_docs_rw on public.ddp_docs for all to anon, authenticated
  using (col in ('acts', 'snap', 'meta')) with check (col in ('acts', 'snap', 'meta') and pg_column_size(data) < 300000);
grant select, insert, update, delete on public.ddp_docs to anon, authenticated;
revoke execute on function public.ddp_acquire(text, text, int) from public;
grant execute on function public.ddp_acquire(text, text, int) to anon, authenticated;

alter table public.ddp_docs replica identity full; -- deletes carry `col`, so realtime filters see them

-- Realtime: push every change to open games.
do $$ begin
  alter publication supabase_realtime add table public.ddp_docs;
exception when duplicate_object then null; end $$;
