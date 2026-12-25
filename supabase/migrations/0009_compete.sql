-- Leaderboard and head-to-head challenges. Run once in the Supabase SQL editor.

-- Students can hide themselves from the leaderboard (and from being challenged) in Settings.
alter table public.profile add column if not exists on_leaderboard boolean not null default true;

-- One challenge: both players answer the same questions; the server grades and times each side.
-- Only the server (service role) reads or writes this table, after checking who is asking.
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  challenger uuid not null references auth.users (id) on delete cascade,
  opponent uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  question_ids text[] not null,
  status text not null default 'challenger' check (status in ('challenger', 'opponent', 'done', 'declined')),
  c_started_at timestamptz,
  c_answers jsonb,
  c_score int,
  c_time_s int,
  o_started_at timestamptz,
  o_answers jsonb,
  o_score int,
  o_time_s int,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  check (challenger <> opponent)
);
create index if not exists challenges_challenger_idx on public.challenges (challenger, created_at desc);
create index if not exists challenges_opponent_idx on public.challenges (opponent, created_at desc);
alter table public.challenges enable row level security;
revoke all on public.challenges from anon, authenticated;
grant all on public.challenges to service_role;
