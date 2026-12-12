-- Checks every 5 minutes whether a study reminder is due. Run once in the Supabase SQL editor, AFTER migrations 0005 and 0006
-- and after the apps are deployed with their keys. Safe to re-run (it replaces the old schedule).
--
-- Before running: replace PASTE_REMINDER_SECRET_HERE with the same REMINDER_SECRET you set in Vercel.
-- Don't save the real secret in this file: it is committed to GitHub.
-- Only one schedule is needed. It sends reminders to both apps' students.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'study-reminders',
  '*/5 * * * *',
  $job$
  select net.http_post(
    url := 'https://rahmah-study.vercel.app/api/reminders/run',
    headers := jsonb_build_object('Authorization', 'Bearer PASTE_REMINDER_SECRET_HERE', 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $job$
);

-- To see recent replies:  select status_code, content, created from net._http_response order by created desc limit 5;
-- To stop all reminders:  select cron.unschedule('study-reminders');
