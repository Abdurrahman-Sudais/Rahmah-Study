-- Adds Computer Studies as a fifth subject. Run once in the Supabase SQL editor, then re-run supabase/seed.sql.
-- Safe to re-run. UTME mix still uses only Biology, Physics, Chemistry and English (decided in the app).

alter table public.questions drop constraint if exists questions_subject_check;
alter table public.questions add constraint questions_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies'));

alter table public.attempts drop constraint if exists attempts_subject_check;
alter table public.attempts add constraint attempts_subject_check
  check (subject in ('biology','physics','chemistry','english','computer_studies','mix'));
