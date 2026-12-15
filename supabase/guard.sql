-- v0.26 (2026-12-15): server-side guard. A browser tab left open on an old version wrote an old snapshot over the city
-- (07:27 BKK). From now on the database itself refuses any snapshot that does not replace the live one, any write to the
-- old part paths (snap/p0…) that old versions use, and deleting an action that has no archive copy.
create or replace function public.ddp_guard() returns trigger language plpgsql as $$
declare h jsonb;
begin
  if tg_op in ('INSERT', 'UPDATE') then
    if new.path ~ '^snap/p[0-9]+$' then raise exception 'ddp_guard: legacy snapshot path refused'; end if;
    if new.path = 'snap/head' then
      if tg_op = 'UPDATE' then h := old.data; else select data into h from public.ddp_docs where path = 'snap/head'; end if;
      if h is not null and coalesce(new.data->>'prev', '') <> coalesce(h->>'ver', '') then
        raise exception 'ddp_guard: stale snapshot refused';
      end if;
    end if;
    return new;
  end if;
  -- DELETE
  if old.path = 'snap/head' then raise exception 'ddp_guard: head cannot be deleted'; end if;
  if old.path like 'acts/%' and not exists (select 1 from public.ddp_docs where path = 'meta/arch-' || substr(old.path, 6)) then
    raise exception 'ddp_guard: delete without archive refused';
  end if;
  if old.col = 'snap' then
    select data into h from public.ddp_docs where path = 'snap/head';
    if h is not null and old.data->>'ver' = h->>'ver' then raise exception 'ddp_guard: live snapshot part'; end if;
  end if;
  return old;
end $$;
drop trigger if exists ddp_guard on public.ddp_docs;
create trigger ddp_guard before insert or update or delete on public.ddp_docs for each row execute function public.ddp_guard();
