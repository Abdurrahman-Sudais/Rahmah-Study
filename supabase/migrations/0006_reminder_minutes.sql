-- Lets reminder times be any 5 minutes (7:05, 7:10…), not just the hour and half hour.
-- Run once in the Supabase SQL editor, after 0005. Safe to re-run. Both apps share this database.

alter table public.reminders drop constraint if exists reminders_remind_at_check;
alter table public.reminders add constraint reminders_remind_at_check check (remind_at ~ '^([01][0-9]|2[0-3]):[0-5][05]$');

-- Check every 5 minutes instead of 15, so reminders arrive on time. Keeps the secret that is already in the schedule.
-- Does nothing if the schedule hasn't been made yet (supabase/reminders-schedule.sql makes it with 5 minutes).
do $$
declare
  job bigint;
begin
  if to_regclass('cron.job') is null then return; end if;
  execute $q$select jobid from cron.job where jobname = 'study-reminders'$q$ into job;
  if job is not null then
    execute format('select cron.alter_job(job_id := %s, schedule := %L)', job, '*/5 * * * *');
  end if;
end $$;
