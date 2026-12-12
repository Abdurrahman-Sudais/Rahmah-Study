-- Study reminders: each student's reminder time, and the phones that agreed to get notifications.
-- Run once in the Supabase SQL editor. Safe to re-run. Both apps share this database.
-- After this, run the schedule in supabase/reminders-schedule.sql.

create table if not exists public.reminders (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  enabled      boolean not null default true,
  remind_at    text not null default '19:00' check (remind_at ~ '^([01][0-9]|2[0-3]):(00|30)$'), -- Nigeria time
  since        date not null default current_date, -- when reminders were last turned on or changed
  last_sent_on date,                               -- at most one reminder per day
  updated_at   timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Only the server reads or writes these (it checks who is signed in first), so the browser gets no access at all.
alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
revoke all on public.reminders, public.push_subscriptions from anon, authenticated;
grant all on public.reminders, public.push_subscriptions to service_role;
