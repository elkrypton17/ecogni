alter table public.courses add column units jsonb not null default '[]', add column planned boolean not null default true;
