import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyTestToken } from '@/lib/test-token'
import { scoreAttempt } from '@/lib/scoring'
import { dateKey, streakFromDays } from '@/lib/streak'
import { serverEnv } from '@/lib/env'
import type { AnswerKeyQuestion } from '@/lib/types'

export const dynamic = 'force-dynamic'

// Offline submissions are queued on the device, so allow a generous window after the deadline.
const LATE_GRACE_MS = 7 * 24 * 60 * 60 * 1000

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { token?: unknown; answers?: unknown; durationS?: unknown } | null
  const t = verifyTestToken(body?.token, serverEnv.testTokenSecret())
  if (!t || t.uid !== uid) return NextResponse.json({ error: 'This test could not be verified.' }, { status: 400 })
  if (Date.now() > t.startedAt + t.limitS * 1000 + LATE_GRACE_MS) {
    return NextResponse.json({ error: 'This test is too old to submit.' }, { status: 410 })
  }
  const answers = body?.answers && typeof body.answers === 'object' ? (body.answers as Record<string, unknown>) : {}

  const admin = createAdminClient()
  // Idempotency: a retried submission returns the attempt that was already saved.
  const existing = await admin.from('attempts').select('id').eq('token_nonce', t.nonce).maybeSingle()
  if (existing.data) return NextResponse.json({ attemptId: existing.data.id })

  const { data: keyRows, error } = await admin.from('questions').select('id, subject, answer').in('id', t.ids)
  if (error || !keyRows) return NextResponse.json({ error: 'Could not score the test.' }, { status: 500 })
  const keyById = new Map(keyRows.map((r) => [r.id as string, r as AnswerKeyQuestion]))
  const key = t.ids.map((id) => keyById.get(id)).filter((q): q is AnswerKeyQuestion => Boolean(q))
  const score = scoreAttempt(key, answers)

  // Duration comes from the server clock, capped at the time limit.
  const durationS = Math.min(t.limitS, Math.max(0, Math.round((Date.now() - t.startedAt) / 1000)), Number(body?.durationS) || Infinity)

  const { data: attempt, error: aErr } = await admin
    .from('attempts')
    .insert({
      user_id: uid,
      subject: t.subject,
      mode: 'timed',
      total: score.total,
      correct: score.correct,
      duration_s: durationS,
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
      if (again.data) return NextResponse.json({ attemptId: again.data.id })
    }
    return NextResponse.json({ error: 'Could not save the test.' }, { status: 500 })
  }

  const { error: ansErr } = await admin.from('attempt_answers').insert(
    score.items.map((it, i) => ({ attempt_id: attempt.id, question_id: it.questionId, position: i, chosen: it.chosen, is_correct: it.isCorrect })),
  )
  if (ansErr) {
    await admin.from('attempts').delete().eq('id', attempt.id)
    return NextResponse.json({ error: 'Could not save the answers.' }, { status: 500 })
  }

  // Streak: rebuilt from every test's start day (Nigeria time), so a test submitted late
  // after being offline still lands on the day she actually sat it.
  const { data: history } = await admin.from('attempts').select('started_at').eq('user_id', uid).limit(5000)
  const days = (history ?? []).map((r) => dateKey(new Date(r.started_at as string)))
  const lastDay = days.reduce((a, b) => (b > a ? b : a), days[0])
  const { current, best } = streakFromDays(days, lastDay)
  await admin
    .from('profile')
    .upsert({ user_id: uid, streak_current: current, streak_best: best, last_practice_date: lastDay, updated_at: new Date().toISOString() })

  return NextResponse.json({ attemptId: attempt.id })
}
