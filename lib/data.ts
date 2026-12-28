import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { selectAll } from '@/lib/supabase/select-all'
import { createAdminClient } from '@/lib/supabase/admin'
import { dateKey } from '@/lib/streak'
import { percent } from '@/lib/scoring'
import { mistakeIds, type AnswerRow } from '@/lib/mistakes'
import { SUBJECTS, type Subject, type TestSubject } from '@/lib/types'

export interface Profile {
  user_id: string
  display_name: string
  jamb_date: string | null
  dark_mode: boolean
  streak_current: number
  streak_best: number
  last_practice_date: string | null
  avatar_url?: string | null
  on_leaderboard?: boolean
  /** false until the welcome screen is done; missing before migration 0010, which counts as done. */
  onboarded?: boolean
  /** Their own subject combination; missing or empty means not chosen (see mySubjects). */
  subjects?: string[] | null
  /** UTME target out of 400 and the course, from migration 0014; missing or null means not set. */
  target_score?: number | null
  target_course?: string | null
}

export interface AttemptRow {
  id: string
  subject: TestSubject
  total: number
  correct: number
  duration_s: number
  time_limit_s: number | null
  by_subject: Partial<Record<Subject, { total: number; correct: number }>>
  started_at: string
  created_at: string
}

export const requireUser = cache(async function requireUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const uid = data?.claims?.sub
  if (!uid) redirect('/login')
  return { supabase, uid, email: (data.claims.email as string | undefined) ?? null }
})

const DEFAULT_PROFILE = (uid: string): Profile => ({
  user_id: uid,
  display_name: 'Rahmah',
  jamb_date: null,
  dark_mode: false,
  streak_current: 0,
  streak_best: 0,
  last_practice_date: null,
})

export const getProfile = cache(async function getProfile(): Promise<Profile> {
  const { supabase, uid } = await requireUser()
  const { data } = await supabase.from('profile').select('*').eq('user_id', uid).maybeSingle()
  return (data as Profile | null) ?? DEFAULT_PROFILE(uid)
})

export async function getAttempts(supabase: Awaited<ReturnType<typeof createClient>>, limit = 500): Promise<AttemptRow[]> {
  const { data, error } = await supabase
    .from('attempts')
    .select('id, subject, total, correct, duration_s, time_limit_s, by_subject, started_at, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []) as AttemptRow[]
}

/** Every answer this student has given (right or wrong), for per-topic scores and "My mistakes". RLS keeps it to their own. */
export async function getAnswerRows(supabase: Awaited<ReturnType<typeof createClient>>): Promise<AnswerRow[]> {
  const { data, error } = await selectAll<AnswerRow>((from, to) =>
    supabase.from('attempt_answers').select('question_id, is_correct, attempt_id').order('attempt_id').order('question_id').range(from, to),
  )
  if (error) throw new Error(error.message)
  return data
}

/** The questions she last got wrong (or left blank), newest first. */
export async function getMistakeIds(supabase: Awaited<ReturnType<typeof createClient>>): Promise<string[]> {
  const [rows, attempts] = await Promise.all([getAnswerRows(supabase), getAttempts(supabase, 2000)])
  return mistakeIds(rows, new Map(attempts.map((a) => [a.id, a.created_at])))
}

/** How many questions each subject has. A subject with none yet is shown as "Coming soon". Server only (answer key table). */
export const getQuestionCounts = cache(async function getQuestionCounts(): Promise<Record<Subject, number>> {
  const counts = Object.fromEntries(SUBJECTS.map((s) => [s, 0])) as Record<Subject, number>
  // One count per subject (a head request: no rows sent), so the 1,000-row page limit doesn't apply.
  const db = createAdminClient()
  const results = await Promise.all(SUBJECTS.map((s) => db.from('questions').select('id', { count: 'exact', head: true }).eq('subject', s)))
  SUBJECTS.forEach((s, i) => (counts[s] = results[i].count ?? 0))
  return counts
})

/** Best % per subject, counting each subject's section of a mixed test too. */
export function bestBySubject(attempts: AttemptRow[]): Record<Subject, number | null> {
  const best = Object.fromEntries(SUBJECTS.map((s) => [s, null])) as Record<Subject, number | null>
  for (const a of attempts) {
    for (const s of SUBJECTS) {
      const r = a.by_subject?.[s]
      if (!r || r.total === 0) continue
      const p = percent(r.correct, r.total)
      if (best[s] === null || p > best[s]!) best[s] = p
    }
  }
  return best
}

export function practiceDays(attempts: AttemptRow[]): string[] {
  return [...new Set(attempts.map((a) => dateKey(new Date(a.started_at ?? a.created_at))))]
}

export function subjectRows(attempts: AttemptRow[]) {
  return attempts.flatMap((a) => SUBJECTS.filter((s) => a.by_subject?.[s]).map((s) => ({ subject: s, ...a.by_subject[s]! })))
}
