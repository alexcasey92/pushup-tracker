-- The Climb · cloud sync schema (current state)
-- Applied to Supabase project oyawlbgqatejasikumes via the Supabase MCP, across
-- migrations: create_tracker_state, sync_rpcs, harden_sync_push. This file is the
-- consolidated, re-appliable result for reference and version control.

-- One row per private sync code, holding the {done, max, seeded} state blob.
create table if not exists public.tracker_state (
  sync_code  text primary key,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Lock the table down. RLS is enabled with NO policies on purpose: the anon and
-- authenticated roles get no direct access. The only way in is the code-gated
-- SECURITY DEFINER functions below, which run as the (privileged) owner.
alter table public.tracker_state enable row level security;

comment on table public.tracker_state is
  'The Climb push-up tracker. One row per private sync code, holding the {done,max,seeded} state blob. Reachable only via the code-gated sync_pull / sync_push functions.';

-- Read the row for an exact code (no enumeration of others).
create or replace function public.sync_pull(p_code text)
returns table(state jsonb, updated_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select t.state, t.updated_at
  from public.tracker_state t
  where t.sync_code = p_code;
$$;

-- Upsert the row for a code. Validates the code, the shape, and a size cap so
-- the limit holds even if called directly (not just via the edge function).
create or replace function public.sync_push(p_code text, p_state jsonb)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare ts timestamptz;
begin
  if length(coalesce(p_code, '')) < 8 then
    raise exception 'code must be at least 8 characters';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'state object required';
  end if;
  if pg_column_size(p_state) > 200000 then
    raise exception 'state too large';
  end if;
  insert into public.tracker_state(sync_code, state, updated_at)
  values (p_code, p_state, now())
  on conflict (sync_code) do update
    set state = excluded.state, updated_at = now()
  returning tracker_state.updated_at into ts;
  return ts;
end;
$$;

-- The edge function calls these with the anon key, so anon needs EXECUTE. The
-- functions themselves are the security boundary (code-gated).
revoke all on function public.sync_pull(text) from public;
revoke all on function public.sync_push(text, jsonb) from public;
grant execute on function public.sync_pull(text) to anon, authenticated;
grant execute on function public.sync_push(text, jsonb) to anon, authenticated;
