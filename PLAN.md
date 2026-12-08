# Rahmah's Prep Room — build plan

Personal JAMB/WAEC/NECO CBT practice app for Rahmah.
Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (auth + Postgres) · Vercel.

## Source of design
Figma file "Rahmah's Prep Room" (k21HvmZMf9e3G1OlAl3j0Y). Built so far in Figma: variables (Color/Light,
Color/Dark, Spacing & Radius), text styles, logo, every component, screens 01 Home and 02 Test setup.
The Figma Starter plan's MCP call limit stopped the rest, so screens 03–07 and the desktop layouts are built
in code from the same tokens and components, and each is marked "no Figma frame yet" in the comparison notes.

Token mapping: `app/globals.css` → `@theme` (Tailwind v4). Figma `color/brand/primary` → `--color-primary`
→ class `bg-primary`, etc. Dark values live under `.dark` with the same names (Figma Color/Dark collection).

## Key decisions
- **Answers never reach the browser before submission.** The `questions` table has RLS on with no
  policy for `anon`/`authenticated`, so the browser can't select it at all. Route handlers read it with
  the service-role key on the server.
- **Stateless test token.** `POST /api/test/start` picks the questions, returns them *without* `answer`,
  plus an HMAC-signed token listing the question ids, mode and time limit. `POST /api/test/submit`
  verifies the token, loads the answers on the server, scores, and saves `attempts` + `attempt_answers`.
  The client can't swap questions or forge a score.
- **Offline / dropped connection.** The in-progress test (questions, picks, deadline) lives in
  localStorage. A failed submit is queued and retried on `online`. A service worker caches the app shell
  and static assets, so the installed PWA opens offline.
- **Timer** is based on an absolute deadline (`startedAt + limit`), so refreshing doesn't reset it;
  it auto-submits at 0. The server also rejects submissions far past the deadline + grace.
- **Streak** days use Nigeria time (Africa/Lagos), so late-night study counts for the right day.
- **No UI library.** Hand-rolled components, inline SVG icons, `next/font` Inter. Only runtime deps:
  next, react, @supabase/ssr, @supabase/supabase-js.

## Folder structure
```
rahmahs-prep-room/
├─ app/
│  ├─ layout.tsx              Inter, theme no-flash script, SW registration, metadata
│  ├─ globals.css             Figma tokens → Tailwind @theme (+ .dark)
│  ├─ manifest.ts             PWA manifest "Rahmah's Prep Room"
│  ├─ page.tsx                01 Home
│  ├─ login/page.tsx          magic-link sign-in
│  ├─ auth/callback/route.ts  exchanges the magic-link code for a session
│  ├─ practice/page.tsx       02 Test setup
│  ├─ test/page.tsx           03 CBT screen (client)
│  ├─ results/[id]/page.tsx   04 Results
│  ├─ review/[id]/page.tsx    05 Review mode
│  ├─ progress/page.tsx       06 Rahmah's Progress
│  ├─ settings/page.tsx       07 Settings (+ server actions)
│  └─ api/test/{start,submit}/route.ts
├─ components/
│  ├─ ui/                     Button, OptionTile, SourceTag, CountdownTimer, GridCell, Card, ChoiceChip,
│  │                          Toggle, SelectRow, SubjectCard, Icon, Logo
│  ├─ NavBar.tsx, TabBar.tsx, Greeting.tsx, ThemeToggle.tsx …
│  └─ test/                   TestRunner, QuestionGrid, SubmitDialog
├─ lib/
│  ├─ scoring.ts              pure scoring           (tested)
│  ├─ selection.ts            mix split + shuffle    (tested)
│  ├─ streak.ts               streak + calendar      (tested)
│  ├─ messages.ts             greeting + result wording (tested)
│  ├─ source.ts               "JAMB 2019" → {exam, year} (tested)
│  ├─ test-token.ts           HMAC sign/verify       (tested)
│  ├─ test-storage.ts         localStorage in-progress test
│  └─ supabase/{server,client,admin}.ts
├─ proxy.ts                   refreshes the Supabase session, guards pages
├─ supabase/migrations/0001_init.sql   tables, RLS, profile trigger
├─ scripts/seed.ts            loads questions.json → questions table
├─ scripts/make-icons.mjs     PWA icons from the logo SVG
├─ public/sw.js, public/icons/*
├─ tests/*.test.ts            Vitest
└─ questions.json             400 past questions
```

## Order
1. Tokens + UI components → 2. Screens (compare each with its Figma frame) → 3. Supabase schema, RLS,
seed, auth → 4. Vitest → 5. PWA → 6. Deploy to Vercel (needs your Supabase + Vercel access).
