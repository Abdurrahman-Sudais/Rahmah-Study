# Rahmah's Prep Room

A personal JAMB / WAEC / NECO CBT practice app for Rahmah. Built with Next.js, Tailwind and Supabase. See `PLAN.md` for how it works.

## Set up Supabase (once)

1. In the Supabase dashboard, open **SQL Editor**, paste the whole of `supabase/migrations/0001_init.sql` and click **Run**.
   This creates the tables and the security rules. Then do the same with `supabase/migrations/0003_computer_studies.sql`
   and `supabase/migrations/0004_mathematics.sql`, which add Computer Studies and Mathematics as subjects.
   (The question bank is shared with Abdurraheem's app; Mathematics only shows in his.)
2. Open a new SQL query, paste the whole of `supabase/seed.sql` and click **Run**. This loads the 600 questions (Biology, Physics, Chemistry, English, Computer Studies and Mathematics).
   (`npm run seed:sql` rebuilds that file from `questions.json` if you add questions.)
3. Open a new SQL query, paste the whole of `supabase/migrations/0002_grants.sql` and click **Run**. This lets the signed-in app read its own data.
4. **Authentication → URL Configuration** (needed for "Forgot password?" emails):
   - Site URL: your Vercel address, e.g. `https://rahmahs-prep-room.vercel.app`
   - Redirect URLs: add `https://rahmahs-prep-room.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`
   Supabase's built-in email sender only sends a few emails an hour. That's plenty for one person; for more,
   add your own SMTP under **Authentication → Emails**.
5. **Authentication → Sign In / Providers → Email**: leave email turned on. Sign-in is email + password. Accounts made on the
   app's **Create an account** screen are confirmed straight away, so no verification email is sent.

### An account that was made with the old email links

It has no password yet. Set one in **SQL Editor** (put in the real email and a password of at least 8 characters):

```sql
update auth.users
set encrypted_password = extensions.crypt('her-new-password', extensions.gen_salt('bf'))
where email = 'rahmah@example.com';
```

All her tests, scores and streak stay as they are.

## Environment variables

Set these in Vercel (**Project → Settings → Environment Variables**) and in `.env.local` for running it on your computer:

| Name | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API (`https://<project>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys → **publishable** key (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → **secret** key (`sb_secret_…`). Keep this private: never commit it or put it in a `NEXT_PUBLIC_` variable. |
| `TEST_TOKEN_SECRET` | Any long random string, e.g. the output of `openssl rand -hex 32` |
| `ALLOWED_EMAILS` | Optional but recommended. Comma-separated emails that may create an account and sign in (e.g. Rahmah's). Empty = anyone with the link can make an account. |
| `ADMIN_EMAILS` | Optional. Comma-separated emails that may open the admin dashboard at `/admin`. They can always create an account and sign in, even when `ALLOWED_EMAILS` is set. |

## Study reminders

Optional. A notification on the phone at a chosen time (Nigeria), only on days without a test. Set it up once for both apps:

1. Run `supabase/migrations/0005_reminders.sql`, then `0006_reminder_minutes.sql`, in the Supabase SQL editor.
2. Add `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and `REMINDER_SECRET` (see `.env.example`) to **both** Vercel projects, with the same values, then redeploy both.
3. Put your `REMINDER_SECRET` into `supabase/reminders-schedule.sql` **in the SQL editor** (not in the file, which is on GitHub) and run it.
4. On each phone, open the app and tap **Turn on**.

Students change their time in Settings. The admin can change it, turn it off or send a test from the student's page in `/admin`.

## Study notes

The **Study** tab has notes for every subject, read from `data/notes/`. To replace them, run
`node scripts/import-notes.mjs path/to/notes.json`, then `npm test` to check them, and deploy. No database change is needed.

The **JAMB 2027 novel**, *Wounds to Wings*, has its own study guide at `/study/wounds-to-wings` (`data/notes/novel.json`, written
in our own words from the book, not the book's text), and 72 practice questions in the English bank labelled
"JAMB 2027 novel (practice)". To put the questions live, run `supabase/seed.sql` again in the Supabase SQL editor.

## Admin dashboard

Open `/admin` on the site (e.g. `https://rahmah-study.vercel.app/admin`) and sign in with an email listed in `ADMIN_EMAILS`.
Use your own email, not a student's: every other account is treated as a student. The first time, use **Create an account**.

It shows every student on the shared Supabase project, so Rahmah and Abdurraheem appear in either app's dashboard:
time spent (the total time of submitted tests), tests taken, average and best scores, streaks, minutes per day,
score per test, averages per subject, and every test question by question. Anyone else who opens `/admin` gets a 404.

## Deploy to Vercel

Import this GitHub repository at vercel.com/new, add the environment variables above and deploy. Nothing else is needed: Vercel detects Next.js.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest: scoring, mix/shuffle, streak
npm run typecheck
```

Design previews with sample data (no Supabase needed): `/dev/home`, `/dev/setup`, `/dev/test`, `/dev/results`, `/dev/review`, `/dev/progress`, `/dev/settings`. They're turned off in production unless `ENABLE_PREVIEW=1`.
