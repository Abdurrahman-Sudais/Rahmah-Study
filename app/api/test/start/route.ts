import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { selectAll } from '@/lib/supabase/select-all'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectQuestions, type BankItem } from '@/lib/selection'
import { signTestToken } from '@/lib/test-token'
import { serverEnv } from '@/lib/env'
import { isMockSet, MOCK, MOCK_TOTAL, mockCounts } from '@/lib/mock'
import { parseTopic, questionsInTopic } from '@/lib/topics'
import { MIX_SUBJECTS, orderSubjects, QUESTION_COUNTS, TIME_LIMITS_MIN, type PublicQuestion, type TestSubject } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as
    | { subjects?: unknown; subject?: unknown; count?: unknown; minutes?: unknown; shuffle?: unknown; mock?: unknown; topic?: unknown }
    | null
  // `subjects` is a list; the older single `subject` ('mix' = the UTME four) is still accepted.
  const subjects = orderSubjects(Array.isArray(body?.subjects) ? body.subjects : body?.subject === 'mix' ? [...MIX_SUBJECTS] : [body?.subject])
  // A full JAMB mock: English + 3 subjects, fixed size and time. A topic test: one notes topic of one subject.
  const mock = body?.mock === true
  const topic = body?.topic !== undefined ? parseTopic(subjects[0], body.topic) : null
  const count = mock ? MOCK_TOTAL : Number(body?.count)
  const minutes = mock ? MOCK.minutes : Number(body?.minutes)
  if (
    !body ||
    subjects.length === 0 ||
    (mock && !isMockSet(subjects)) ||
    (body.topic !== undefined && (!topic || subjects.length !== 1)) ||
    (!mock && (!(QUESTION_COUNTS as readonly number[]).includes(count) || !(TIME_LIMITS_MIN as readonly number[]).includes(minutes)))
  ) {
    return NextResponse.json({ error: mock ? 'A JAMB mock needs English and three other subjects.' : 'Invalid test settings.' }, { status: 400 })
  }
  // Saved as the one subject, or 'mix' for two or more (the per-subject breakdown records which).
  const testSubject: TestSubject = subjects.length === 1 ? subjects[0] : 'mix'

  const admin = createAdminClient()
  const { data: bank, error } = await selectAll((from, to) => admin.from('questions').select('id, subject').in('subject', subjects).order('id').range(from, to))
  if (error) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  if (!bank?.length) return NextResponse.json({ error: 'There are no questions for that subject yet.' }, { status: 404 })

  const inTopic = topic && new Set(questionsInTopic(topic.subject, topic.order))
  const pool = inTopic ? (bank as BankItem[]).filter((q) => inTopic.has(q.id)) : (bank as BankItem[])
  if (!pool.length) return NextResponse.json({ error: 'There are no questions for that topic yet.' }, { status: 404 })
  const ids = selectQuestions(pool, { subjects, count, shuffle: body.shuffle !== false, perSubject: mock ? mockCounts(subjects) : undefined, sections: mock })
  // Note: `answer` is deliberately not selected.
  const { data: rows, error: qErr } = await admin.from('questions').select('id, subject, source, question, options').in('id', ids)
  if (qErr || !rows) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  const byId = new Map(rows.map((r) => [r.id as string, r as PublicQuestion]))
  const questions = ids.map((id) => byId.get(id)).filter((q): q is PublicQuestion => Boolean(q))

  const startedAt = Date.now()
  const limitS = minutes * 60
  const token = signTestToken({ uid, subject: testSubject, ids: questions.map((q) => q.id), limitS, startedAt }, serverEnv.testTokenSecret())
  return NextResponse.json({ token, subject: testSubject, subjects, questions, limitS, startedAt }, { headers: { 'Cache-Control': 'no-store' } })
}
