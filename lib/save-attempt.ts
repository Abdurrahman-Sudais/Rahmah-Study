import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { scoreAttempt } from '@/lib/scoring'
import { dateKey, streakFromDays } from '@/lib/streak'
import type { AnswerKeyQuestion, TestSubject } from '@/lib/types'

export interface AttemptToSave {
  uid: string
  subject: TestSubject
  ids: string[]
  answers: Record<string, unknown>
  durationS: number
  limitS: number
  startedAt: number // ms epoch
  /** Unique per test: a retried save returns the attempt already saved instead of a duplicate. */
  nonce: string
}

/**
 * Marks a test against the server's answer key and saves it with its answers, then rebuilds the streak.
 * Used by online submissions (signed token) and by offline tests synced later; either way the server's
 * own key decides the score, never the device.
 */
export async function saveAttempt(t: AttemptToSave): Promise<{ attemptId: string } | { error: string; status: number }> {
  const admin = createAdminClient()
  const existing = await admin.from('attempts').select('id').eq('token_nonce', t.nonce).maybeSingle()
  if (existing.data) return { attemptId: existing.data.id }

  const { data: keyRows, error } = await admin.from('questions').select('id, subject, answer').in('id', t.ids)
  if (error || !keyRows) return { error: 'Could not score the test.', status: 500 }
  const keyById = new Map(keyRows.map((r) => [r.id as string, r as AnswerKeyQuestion]))
  const key = t.ids.map((id) => keyById.get(id)).filter((q): q is AnswerKeyQuestion => Boolean(q))
  if (key.length === 0) return { error: 'None of these questions exist.', status: 400 }
  const score = scoreAttempt(key, t.answers)

  const { data: attempt, error: aErr } = await admin
    .from('attempts')
    .insert({
      user_id: t.uid,
      subject: t.subject,
      mode: 'timed',
      total: score.total,
      correct: score.correct,
      duration_s: t.durationS,
      time_limit_s: t.limitS,
      by_subject: score.bySubject,
      started_at: new Date(t.startedAt).toISOString(),
      token_nonce: t.nonce,
    })
    .select('id')
    .single()
  if (aErr || !attempt) {
    if (aErr?.code === '23505') {
      const again = await admin.from('attempts').select('id').eq('token_nonce', t.nonce).single()
      if (again.data) return { attemptId: again.data.id }
    }
    return { error: 'Could not save the test.', status: 500 }
  }

  const { error: ansErr } = await admin.from('attempt_answers').insert(
    score.items.map((it, i) => ({ attempt_id: attempt.id, question_id: it.questionId, position: i, chosen: it.chosen, is_correct: it.isCorrect })),
  )
  if (ansErr) {
    await admin.from('attempts').delete().eq('id', attempt.id)
    return { error: 'Could not save the answers.', status: 500 }
  }

  // Streak: rebuilt from every test's start day (Nigeria time), so a test synced late
  // after being offline still lands on the day it was actually taken.
  const { data: history } = await admin.from('attempts').select('started_at').eq('user_id', t.uid).limit(5000)
  const days = (history ?? []).map((r) => dateKey(new Date(r.started_at as string)))
  const lastDay = days.reduce((a, b) => (b > a ? b : a), days[0])
  const { current, best } = streakFromDays(days, lastDay)
  await admin
    .from('profile')
    .upsert({ user_id: t.uid, streak_current: current, streak_best: best, last_practice_date: lastDay, updated_at: new Date().toISOString() })

  return { attemptId: attempt.id }
}
