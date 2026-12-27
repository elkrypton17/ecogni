create table public.writer (
  id boolean primary key default true check (id),
  running boolean not null default false,
  run uuid not null default gen_random_uuid(),
  cap_credits numeric not null default 0 check (cap_credits between 0 and 20000),
  spent_credits numeric not null default 0,
  total_credits numeric not null default 0,
  written int not null default 0,
  fails jsonb not null default '{}',
  note text not null default '',
  beat timestamptz not null default now()
);
insert into public.writer default values;
alter table public.writer enable row level security;
revoke all on public.writer from anon, authenticated;
grant all on public.writer to service_role;
create function public.writer_add(credits numeric, saved int, failed text) returns boolean language sql security invoker set search_path = '' as
$$ update public.writer set spent_credits = spent_credits + credits, total_credits = total_credits + credits, written = written + saved, beat = now(),
  fails = case when failed is null then fails else jsonb_set(fails, array[failed], to_jsonb(coalesce((fails->>failed)::int, 0) + 1)) end
  where id returning running and spent_credits < cap_credits $$;
revoke all on function public.writer_add(numeric,int,text) from public, anon, authenticated;
grant execute on function public.writer_add(numeric,int,text) to service_role;
