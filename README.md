# Rahmah's Prep Room

A personal JAMB / WAEC / NECO CBT practice app for Rahmah. Built with Next.js, Tailwind and Supabase. See `PLAN.md` for how it works.

## Set up Supabase (once)

1. In the Supabase dashboard, open **SQL Editor**, paste the whole of `supabase/migrations/0001_init.sql` and click **Run**.
   This creates the tables and the security rules.
2. Open a new SQL query, paste the whole of `supabase/seed.sql` and click **Run**. This loads the 400 questions.
   (`npm run seed:sql` rebuilds that file from `questions.json` if you add questions.)
3. **Authentication → URL Configuration**:
   - Site URL: `https://rahmahs-prep-room.vercel.app` (or whatever address Vercel gives you)
   - Redirect URLs: add `https://rahmahs-prep-room.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`
4. **Authentication → Sign In / Providers → Email**: leave email turned on. Magic links are the only sign-in.

## Environment variables

Set these in Vercel (**Project → Settings → Environment Variables**) and in `.env.local` for running it on your computer:

| Name | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API (`https://<project>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys → **publishable** key (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → **secret** key (`sb_secret_…`). Keep this private: never commit it or put it in a `NEXT_PUBLIC_` variable. |
| `TEST_TOKEN_SECRET` | Any long random string, e.g. the output of `openssl rand -hex 32` |
| `NEXT_PUBLIC_SITE_URL` | The site's address, e.g. `https://rahmahs-prep-room.vercel.app` |
| `ALLOWED_EMAILS` | Optional. Comma-separated emails that may sign in (e.g. Rahmah's). Empty = anyone. |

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
