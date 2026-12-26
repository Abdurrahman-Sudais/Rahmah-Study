-- Each student's own subject combination (shown on Home). Run once in the Supabase SQL editor.
-- Empty means "not chosen yet", which shows the original six.
alter table public.profile add column if not exists subjects text[];
