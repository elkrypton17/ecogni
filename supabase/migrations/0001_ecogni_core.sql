create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  programme text check (programme in ('C','N','M','P','L')),
  level int check (level in (100,200,300,400)),
  role text not null default 'student' check (role in ('student','lecturer','admin')),
  teaches text[] not null default '{}' check (teaches <@ array['C','N','M','P','L']),
  created_at timestamptz not null default now()
);
create table public.courses (
  id text primary key,
  title text not null check (char_length(title) between 3 and 160),
  programmes text[] not null check (programmes <@ array['C','N','M','P','L'] and cardinality(programmes) > 0),
  level int not null check (level in (100,200,300,400)),
  blurb text not null default '' check (char_length(blurb) <= 400),
  topics text[] not null check (cardinality(topics) between 1 and 60),
  published boolean not null default true,
  written int[] not null default '{}',
  reviewed int[] not null default '{}',
  updated_at timestamptz not null default now()
);
create table public.lessons (
  course_id text not null references public.courses(id) on delete cascade,
  n int not null check (n >= 0 and n < 60),
  title text not null,
  minutes int not null default 8,
  goal text not null default '',
  body text not null check (char_length(body) <= 40000),
  terms jsonb not null default '[]',
  checks jsonb not null default '[]',
  cards jsonb not null default '[]',
  source text not null default 'ai' check (source in ('ai','ecogni','lecturer')),
  status text not null default 'unreviewed' check (status in ('unreviewed','reviewed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (course_id, n)
);
create index lessons_reviewed_by on public.lessons(reviewed_by);
create index lessons_queue on public.lessons(status, updated_at);
create table public.progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  n int not null,
  done_at timestamptz not null default now(),
  primary key (user_id, course_id, n)
);
create index progress_course on public.progress(course_id);
create table public.card_state (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card text not null check (char_length(card) <= 200),
  box int not null default 0 check (box between 0 and 6),
  due timestamptz not null default now(),
  primary key (user_id, card)
);
create table public.exam_results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  score int not null check (score >= 0),
  total int not null check (total > 0 and score <= total),
  at timestamptz not null default now()
);
create index exam_user on public.exam_results(user_id, at desc);
create index exam_course on public.exam_results(course_id);
create table public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id text not null,
  n int not null,
  message text not null check (char_length(message) between 3 and 1000),
  resolved boolean not null default false,
  at timestamptz not null default now(),
  foreign key (course_id, n) references public.lessons(course_id, n) on delete cascade
);
create index reports_user on public.reports(user_id);
create index reports_lesson on public.reports(course_id, n);
create table public.settings (
  id boolean primary key default true check (id),
  free_for_all boolean not null default true,
  free_lessons int not null default 2 check (free_lessons between 0 and 60),
  lessons_per_day int not null default 15 check (lessons_per_day between 0 and 200),
  tutor_per_day int not null default 60 check (tutor_per_day between 0 and 1000)
);
insert into public.settings default values;
create table public.plans (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  price_pesewas int not null check (price_pesewas between 100 and 10000000),
  days int not null check (days between 1 and 1000),
  active boolean not null default false
);
create table public.payments (
  reference text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(id),
  amount_pesewas int not null,
  days int not null,
  status text not null default 'pending' check (status in ('pending','paid','mismatch')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index payments_user on public.payments(user_id);
create index payments_plan on public.payments(plan_id);
create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ends_at timestamptz not null
);
create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  kind text not null check (kind in ('lesson','tutor')),
  used int not null default 0,
  primary key (user_id, day, kind)
);

create function private.my_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = (select auth.uid()) $$;
create function private.can_teach(c text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and (p.role = 'admin' or (p.role = 'lecturer' and exists (select 1 from public.courses k where k.id = c and k.programmes && p.teaches)))) $$;
create function private.can_read(u uuid, c text, i int) returns boolean language sql stable security definer set search_path = '' as
$$ select u is not null and exists (select 1 from public.courses k where k.id = c and k.published) and (
  exists (select 1 from public.settings s where s.free_for_all or i < s.free_lessons)
  or exists (select 1 from public.subscriptions x where x.user_id = u and x.ends_at > now())
  or exists (select 1 from public.profiles p where p.id = u and p.role in ('lecturer','admin'))) $$;

create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  insert into public.profiles(id, name, programme, level) values (new.id, left(coalesce(new.raw_user_meta_data->>'name',''),80),
    case when new.raw_user_meta_data->>'programme' in ('C','N','M','P','L') then new.raw_user_meta_data->>'programme' end,
    case when new.raw_user_meta_data->>'level' in ('100','200','300','400') then (new.raw_user_meta_data->>'level')::int end);
  return new; end $$;
create trigger ecogni_new_user after insert on auth.users for each row execute function private.new_user();

create function private.guard_profile() returns trigger language plpgsql security invoker set search_path = '' as
$$ begin
  if (new.role is distinct from old.role or new.teaches is distinct from old.teaches or new.id <> old.id) and current_user in ('authenticated','anon')
     and coalesce(private.my_role(),'') <> 'admin' then raise exception 'only an admin can change roles'; end if;
  if current_user = 'authenticated' and old.id = (select auth.uid()) and old.role = 'admin' and new.role <> 'admin' then raise exception 'you cannot remove your own admin role'; end if;
  return new; end $$;
create trigger guard_profile before update on public.profiles for each row execute function private.guard_profile();

create function private.stamp_lesson() returns trigger language plpgsql security invoker set search_path = '' as
$$ begin
  new.updated_at := now();
  if current_user = 'authenticated' then
    if new.status = 'reviewed' then new.reviewed_by := (select auth.uid()); new.reviewed_at := now();
    else new.reviewed_by := null; new.reviewed_at := null; end if;
  end if;
  return new; end $$;
create trigger stamp_lesson before insert or update on public.lessons for each row execute function private.stamp_lesson();

create function private.count_lessons() returns trigger language plpgsql security definer set search_path = '' as
$$ declare c text := coalesce(new.course_id, old.course_id); begin
  update public.courses set written = coalesce((select array_agg(n order by n) from public.lessons where course_id = c), '{}'),
    reviewed = coalesce((select array_agg(n order by n) from public.lessons where course_id = c and status = 'reviewed'), '{}') where id = c;
  return null; end $$;
create trigger count_lessons after insert or delete or update of status on public.lessons for each row execute function private.count_lessons();

create function public.take_ai(u uuid, k text) returns boolean language plpgsql security invoker set search_path = '' as
$$ declare lim int; got int; begin
  select case k when 'lesson' then lessons_per_day else tutor_per_day end into lim from public.settings;
  if lim < 1 then return false; end if;
  insert into public.ai_usage as a (user_id, day, kind, used) values (u, current_date, k, 1)
    on conflict (user_id, day, kind) do update set used = a.used + 1 where a.used < lim returning used into got;
  return got is not null; end $$;
create function public.may_read(u uuid, c text, i int) returns boolean language sql stable security invoker set search_path = '' as $$ select private.can_read(u, c, i) $$;
create function public.confirm_payment(ref text, paid int) returns text language plpgsql security invoker set search_path = '' as
$$ declare p public.payments; begin
  select * into p from public.payments where reference = ref for update;
  if not found then return 'unknown'; end if;
  if p.status = 'paid' then return 'paid'; end if;
  if paid <> p.amount_pesewas then update public.payments set status = 'mismatch' where reference = ref; return 'mismatch'; end if;
  update public.payments set status = 'paid', paid_at = now() where reference = ref;
  insert into public.subscriptions as s (user_id, ends_at) values (p.user_id, now() + make_interval(days => p.days))
    on conflict (user_id) do update set ends_at = greatest(s.ends_at, now()) + make_interval(days => p.days);
  return 'paid'; end $$;

revoke all on all functions in schema private from public, anon;
grant execute on function private.my_role(), private.can_teach(text), private.can_read(uuid,text,int) to authenticated, service_role;
revoke all on function public.take_ai(uuid,text), public.may_read(uuid,text,int), public.confirm_payment(text,int) from public, anon, authenticated;
grant execute on function public.take_ai(uuid,text), public.may_read(uuid,text,int), public.confirm_payment(text,int) to service_role;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.progress enable row level security;
alter table public.card_state enable row level security;
alter table public.exam_results enable row level security;
alter table public.reports enable row level security;
alter table public.settings enable row level security;
alter table public.plans enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_usage enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant select on public.courses, public.settings, public.plans to anon;
grant select on all tables in schema public to authenticated;
grant update (name, programme, level, role, teaches) on public.profiles to authenticated;
grant insert, update, delete on public.courses, public.plans to authenticated;
grant update on public.settings to authenticated;
grant insert, update on public.lessons to authenticated;
grant insert, delete on public.progress to authenticated;
grant update (done_at) on public.progress to authenticated;
grant insert, update, delete on public.card_state to authenticated;
grant insert (course_id, score, total) on public.exam_results to authenticated;
grant insert (course_id, n, message) on public.reports to authenticated;
grant update (resolved) on public.reports to authenticated;

create policy read_profile on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy edit_profile on public.profiles for update to authenticated using (id = (select auth.uid()) or (select private.my_role()) = 'admin') with check (id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy read_courses_anon on public.courses for select to anon using (published);
create policy read_courses on public.courses for select to authenticated using (published or (select private.my_role()) in ('admin','lecturer'));
create policy add_courses on public.courses for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy edit_courses on public.courses for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy drop_courses on public.courses for delete to authenticated using ((select private.my_role()) = 'admin');
create policy read_lessons on public.lessons for select to authenticated using (private.can_read((select auth.uid()), course_id, n) or private.can_teach(course_id));
create policy add_lessons on public.lessons for insert to authenticated with check (private.can_teach(course_id));
create policy edit_lessons on public.lessons for update to authenticated using (private.can_teach(course_id)) with check (private.can_teach(course_id));
create policy own_progress on public.progress for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_cards on public.card_state for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read_exams on public.exam_results for select to authenticated using (user_id = (select auth.uid()));
create policy add_exams on public.exam_results for insert to authenticated with check (user_id = (select auth.uid()));
create policy read_reports on public.reports for select to authenticated using (user_id = (select auth.uid()) or private.can_teach(course_id));
create policy add_reports on public.reports for insert to authenticated with check (user_id = (select auth.uid()));
create policy edit_reports on public.reports for update to authenticated using (private.can_teach(course_id)) with check (private.can_teach(course_id));
create policy read_settings on public.settings for select to anon, authenticated using (true);
create policy edit_settings on public.settings for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy read_plans_anon on public.plans for select to anon using (active);
create policy read_plans on public.plans for select to authenticated using (active or (select private.my_role()) = 'admin');
create policy add_plans on public.plans for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy edit_plans on public.plans for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy drop_plans on public.plans for delete to authenticated using ((select private.my_role()) = 'admin');
create policy read_payments on public.payments for select to authenticated using (user_id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy read_subs on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy read_usage on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));
