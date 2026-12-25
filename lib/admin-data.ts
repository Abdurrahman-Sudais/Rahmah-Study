import 'server-only'
import { cache } from 'react'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminEmail } from '@/lib/env'
import { studentStats, type AdminAttempt, type StudentStats } from '@/lib/admin-stats'
import type { Choice } from '@/lib/types'

export interface Student {
  id: string
  name: string
  email: string | null
  jambDate: string | null
  joined: string
  lastSignIn: string | null
  avatarUrl: string | null
}

export interface StudentWithStats extends Student {
  stats: StudentStats
  attempts: AdminAttempt[] // newest first
}

/**
 * Only emails in ADMIN_EMAILS get past this. Everyone else sees a plain 404, so the page's existence isn't advertised.
 * All reads below use the service-role key, which skips Row Level Security, so this check must run first on every
 * admin page and action.
 */
export const requireAdmin = cache(async function requireAdmin() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims?.sub) redirect('/login?next=/admin')
  const email = (data.claims.email as string | undefined) ?? null
  if (!isAdminEmail(email)) notFound()
  return { uid: data.claims.sub, email }
})

const ATTEMPT_COLUMNS = 'id, user_id, subject, total, correct, duration_s, time_limit_s, by_subject, started_at, created_at'

/** Every non-admin account on the shared backend, with their stats. Both apps' students show up here. */
export async function loadStudents(today: string, days = 14): Promise<StudentWithStats[]> {
  await requireAdmin()
  const db = createAdminClient()
  const [usersRes, profilesRes, attemptsRes] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    db.from('profile').select('user_id, display_name, jamb_date, avatar_url, created_at'),
    db.from('attempts').select(ATTEMPT_COLUMNS).order('created_at', { ascending: false }).limit(10000),
  ])
  if (usersRes.error) throw usersRes.error
  if (profilesRes.error) throw profilesRes.error
  if (attemptsRes.error) throw attemptsRes.error

  const profiles = new Map((profilesRes.data ?? []).map((p) => [p.user_id as string, p]))
  const byUser = new Map<string, AdminAttempt[]>()
  for (const a of (attemptsRes.data ?? []) as AdminAttempt[]) {
    const list = byUser.get(a.user_id) ?? []
    list.push(a)
    byUser.set(a.user_id, list)
  }

  return usersRes.data.users
    .filter((u) => !isAdminEmail(u.email))
    .map((u) => {
      const p = profiles.get(u.id)
      const attempts = byUser.get(u.id) ?? []
      return {
        id: u.id,
        name: (p?.display_name as string | undefined) ?? u.email?.split('@')[0] ?? 'Student',
        email: u.email ?? null,
        jambDate: (p?.jamb_date as string | null | undefined) ?? null,
        joined: u.created_at,
        lastSignIn: u.last_sign_in_at ?? null,
        avatarUrl: (p?.avatar_url as string | null | undefined) ?? null,
        attempts,
        stats: studentStats(attempts, today, days),
      }
    })
    .sort((a, b) => (b.stats.lastActive ?? '').localeCompare(a.stats.lastActive ?? '') || a.name.localeCompare(b.name))
}

export async function loadStudent(id: string, today: string): Promise<StudentWithStats | null> {
  const all = await loadStudents(today, 30)
  return all.find((s) => s.id === id) ?? null
}

export interface AttemptQuestion {
  position: number
  id: string
  subject: string
  source: string
  question: string
  options: Record<Choice, string>
  answer: Choice
  chosen: Choice | null
  isCorrect: boolean
}

/** One submitted test with every question, the student's pick and the right answer. */
export async function loadAttempt(id: string) {
  await requireAdmin()
  const db = createAdminClient()
  const [{ data: attempt }, { data: answers }] = await Promise.all([
    db.from('attempts').select(ATTEMPT_COLUMNS).eq('id', id).maybeSingle(),
    db.from('attempt_answers').select('question_id, position, chosen, is_correct').eq('attempt_id', id).order('position'),
  ])
  if (!attempt) return null
  const ids = (answers ?? []).map((a) => a.question_id as string)
  const { data: qs } = ids.length
    ? await db.from('questions').select('id, subject, source, question, options, answer').in('id', ids)
    : { data: [] }
  const byId = new Map((qs ?? []).map((q) => [q.id as string, q]))
  const questions: AttemptQuestion[] = (answers ?? []).flatMap((a) => {
    const q = byId.get(a.question_id as string)
    if (!q) return []
    return [
      {
        position: a.position as number,
        id: q.id as string,
        subject: q.subject as string,
        source: q.source as string,
        question: q.question as string,
        options: q.options as Record<Choice, string>,
        answer: q.answer as Choice,
        chosen: (a.chosen as Choice | null) ?? null,
        isCorrect: Boolean(a.is_correct),
      },
    ]
  })
  return { attempt: attempt as AdminAttempt, questions }
}
