-- Rahmah's Prep Room — schema, RLS and profile trigger.
-- Run in the Supabase SQL editor (or `supabase db push`).

-- ───────────────────────── questions ─────────────────────────
-- Holds the answer key. The browser must never read this table: RLS is on and there is NO policy
-- for anon/authenticated, and table privileges are revoked. Only the service role (server) reads it.
create table if not exists public.questions (
  id          text primary key,
  subject     text not null check (subject in ('biology','physics','chemistry','english')),
  source      text not null,
  exam        text check (exam in ('JAMB','WAEC','NECO')),
  year        int  check (year between 1970 and 2100),
  question    text not null,
  options     jsonb not null check (jsonb_typeof(options) = 'object' and options ?& array['A','B','C','D']),
  answer      char(1) not null check (answer in ('A','B','C','D')),
  created_at  timestamptz not null default now()
);
create index if not exists questions_subject_idx on public.questions (subject);
alter table public.questions enable row level security;
revoke all on public.questions from anon, authenticated;

-- ───────────────────────── profile ─────────────────────────
create table if not exists public.profile (
  user_id            uuid primary key references auth.users (id) on delete cascade,
  display_name       text not null default 'Rahmah' check (char_length(display_name) between 1 and 40),
  jamb_date          date,
  dark_mode          boolean not null default false,
  -- streak data (Nigeria calendar days); written by the server when a test is submitted
  streak_current     int  not null default 0 check (streak_current >= 0),
  streak_best        int  not null default 0 check (streak_best >= 0),
  last_practice_date date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
alter table public.profile enable row level security;

drop policy if exists "profile: read own" on public.profile;
create policy "profile: read own" on public.profile
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "profile: update own" on public.profile;
create policy "profile: update own" on public.profile
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- She may change her name, exam date and theme; streak columns are server-managed.
revoke insert, update, delete on public.profile from anon, authenticated;
grant select on public.profile to authenticated;
grant update (display_name, jamb_date, dark_mode, updated_at) on public.profile to authenticated;

-- Create the profile row automatically when she first signs in.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profile (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── attempts ─────────────────────────
create table if not exists public.attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  subject      text not null check (subject in ('biology','physics','chemistry','english','mix')),
  mode         text not null default 'timed' check (mode in ('timed')),
  total        int  not null check (total > 0),
  correct      int  not null check (correct between 0 and total),
  duration_s   int  not null check (duration_s >= 0),
  time_limit_s int,
  by_subject   jsonb not null default '{}'::jsonb, -- {"biology":{"total":10,"correct":9},…}
  started_at   timestamptz not null default now(),
  token_nonce  text unique, -- makes a retried submission (after a dropped connection) idempotent
  created_at   timestamptz not null default now()
);
create index if not exists attempts_user_created_idx on public.attempts (user_id, created_at desc);
alter table public.attempts enable row level security;

drop policy if exists "attempts: read own" on public.attempts;
create policy "attempts: read own" on public.attempts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "attempts: delete own" on public.attempts;
create policy "attempts: delete own" on public.attempts
  for delete to authenticated using (user_id = (select auth.uid()));
-- No insert/update policy: attempts are written only by the server after it scores the test.
revoke insert, update on public.attempts from anon, authenticated;

-- ───────────────────────── attempt_answers ─────────────────────────
create table if not exists public.attempt_answers (
  attempt_id  uuid not null references public.attempts (id) on delete cascade,
  question_id text not null references public.questions (id),
  position    int  not null,
  chosen      char(1) check (chosen in ('A','B','C','D')),
  is_correct  boolean not null,
  primary key (attempt_id, question_id)
);
create index if not exists attempt_answers_question_idx on public.attempt_answers (question_id);
alter table public.attempt_answers enable row level security;

drop policy if exists "attempt_answers: read own" on public.attempt_answers;
create policy "attempt_answers: read own" on public.attempt_answers
  for select to authenticated using (
    exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = (select auth.uid()))
  );
revoke insert, update, delete on public.attempt_answers from anon, authenticated;
