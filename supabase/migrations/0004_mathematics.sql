-- Allows Mathematics as a subject (added to Abdurraheem's app; Rahmah's app doesn't show it).
-- Run once in the Supabase SQL editor. Safe to re-run. Both apps share this database.

alter table public.questions drop constraint if exists questions_subject_check;
alter table public.questions add constraint questions_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies','mathematics'));

alter table public.attempts drop constraint if exists attempts_subject_check;
alter table public.attempts add constraint attempts_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies','mathematics','mix'));
