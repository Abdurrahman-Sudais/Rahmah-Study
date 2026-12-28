-- Each student's UTME target: the score they're aiming for (out of 400) and, optionally, the course.
-- Saved by the server for the student's own row. Run once in the Supabase SQL editor. Safe to re-run.
alter table public.profile add column if not exists target_score int check (target_score between 100 and 400);
alter table public.profile add column if not exists target_course text check (char_length(target_course) <= 60);
