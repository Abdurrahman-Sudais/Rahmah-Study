import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectQuestions, type BankItem } from '@/lib/selection'
import { signTestToken } from '@/lib/test-token'
import { serverEnv } from '@/lib/env'
import { isTestSubject, MIX_SUBJECTS, QUESTION_COUNTS, TIME_LIMITS_MIN, type PublicQuestion } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { subject?: unknown; count?: unknown; minutes?: unknown; shuffle?: unknown } | null
  const count = Number(body?.count)
  const minutes = Number(body?.minutes)
  if (!body || !isTestSubject(body.subject) || !(QUESTION_COUNTS as readonly number[]).includes(count) || !(TIME_LIMITS_MIN as readonly number[]).includes(minutes)) {
    return NextResponse.json({ error: 'Invalid test settings.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const bankQuery = admin.from('questions').select('id, subject')
  const { data: bank, error } = body.subject === 'mix' ? await bankQuery.in('subject', [...MIX_SUBJECTS]) : await bankQuery.eq('subject', body.subject)
  if (error || !bank?.length) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })

  const ids = selectQuestions(bank as BankItem[], { subject: body.subject, count, shuffle: body.shuffle !== false })
  // Note: `answer` is deliberately not selected.
  const { data: rows, error: qErr } = await admin.from('questions').select('id, subject, source, question, options').in('id', ids)
  if (qErr || !rows) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  const byId = new Map(rows.map((r) => [r.id as string, r as PublicQuestion]))
  const questions = ids.map((id) => byId.get(id)).filter((q): q is PublicQuestion => Boolean(q))

  const startedAt = Date.now()
  const limitS = minutes * 60
  const token = signTestToken({ uid, subject: body.subject, ids: questions.map((q) => q.id), limitS, startedAt }, serverEnv.testTokenSecret())
  return NextResponse.json({ token, subject: body.subject, questions, limitS, startedAt }, { headers: { 'Cache-Control': 'no-store' } })
}
