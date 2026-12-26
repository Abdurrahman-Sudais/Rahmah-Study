-- Removes past questions that turned out to be broken (missing table or diagram, or no correct option).
-- Answer key corrections are applied by re-running seed-more-subjects.sql, which updates existing rows.
delete from public.attempt_answers where question_id in ('eco-001', 'eco-063', 'eco-108', 'eco-140', 'eco-160');
delete from public.questions where id in ('eco-001', 'eco-063', 'eco-108', 'eco-140', 'eco-160');
