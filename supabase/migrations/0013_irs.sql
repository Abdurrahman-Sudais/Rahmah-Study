-- Adds Islamic Religious Studies (IRS) to the shared question bank. Run once in the Supabase SQL editor,
-- then run supabase/seed-irs.sql to load its practice questions. Safe to re-run.
alter table public.questions drop constraint if exists questions_subject_check;
alter table public.questions add constraint questions_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies','mathematics',
    'economics','government','literature','commerce','accounting','geography','crs','irs','civic_education'));

alter table public.attempts drop constraint if exists attempts_subject_check;
alter table public.attempts add constraint attempts_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies','mathematics',
    'economics','government','literature','commerce','accounting','geography','crs','irs','civic_education','mix'));
