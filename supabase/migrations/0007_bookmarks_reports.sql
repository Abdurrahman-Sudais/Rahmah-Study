-- Bookmarks (saved questions and notes pages) and the weekly parent report.
-- Run once in the Supabase SQL editor. Safe to re-run. Both apps share this database.

-- item is 'q:<question id>' or 'n:<subject>/<topic order>'
create table if not exists public.bookmarks (
  user_id    uuid not null references auth.users (id) on delete cascade,
  item       text not null check (item ~ '^(q:[a-z]+-[0-9]+|n:[a-z_-]+/[0-9]+)$'),
  created_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table public.bookmarks enable row level security;

drop policy if exists "bookmarks: read own" on public.bookmarks;
create policy "bookmarks: read own" on public.bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "bookmarks: add own" on public.bookmarks;
create policy "bookmarks: add own" on public.bookmarks
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "bookmarks: remove own" on public.bookmarks;
create policy "bookmarks: remove own" on public.bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.bookmarks to authenticated;
grant all on public.bookmarks to service_role;

-- One row per week once the Sunday report has gone out, so it's sent once even though the schedule runs every 5 minutes.
create table if not exists public.weekly_reports (
  week_start date primary key,
  sent_at    timestamptz not null default now(),
  sent       int not null default 0
);
alter table public.weekly_reports enable row level security;
revoke all on public.weekly_reports from anon, authenticated;
grant all on public.weekly_reports to service_role;
