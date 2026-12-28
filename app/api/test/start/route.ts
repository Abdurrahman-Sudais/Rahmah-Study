import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { selectAll } from '@/lib/supabase/select-all'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectQuestions, shuffle, type BankItem } from '@/lib/selection'
import { signTestToken } from '@/lib/test-token'
import { serverEnv } from '@/lib/env'
import { isMockSet, MOCK, MOCK_TOTAL, mockCounts } from '@/lib/mock'
import { parseTopic, questionsInTopic } from '@/lib/topics'
import { getMistakeIds } from '@/lib/data'
import { MISTAKE_TEST_SIZE } from '@/lib/mistakes'
import { subjectOfId } from '@/lib/compete'
import { groupIds, withPassage } from '@/lib/passages'
import { isLive } from '@/lib/retired'
import { MIX_SUBJECTS, orderSubjects, QUESTION_COUNTS, TIME_LIMITS_MIN, type PublicQuestion, type Subject, type TestSubject } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as
    | { subjects?: unknown; subject?: unknown; count?: unknown; minutes?: unknown; shuffle?: unknown; mock?: unknown; topic?: unknown; mistakes?: unknown }
    | null
  // "My mistakes": up to 20 of the questions she last got wrong, from any subject, in a fresh random order.
  if (body?.mistakes === true) return startMistakes(supabase, uid)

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
  const admin = createAdminClient()
  const { data: bank, error } = await selectAll((from, to) => admin.from('questions').select('id, subject').in('subject', subjects).order('id').range(from, to))
  if (error) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  if (!bank?.length) return NextResponse.json({ error: 'There are no questions for that subject yet.' }, { status: 404 })

  const inTopic = topic && new Set(questionsInTopic(topic.subject, topic.order))
  const live = (bank as BankItem[]).filter((q) => isLive(q.id))
  const pool = inTopic ? live.filter((q) => inTopic.has(q.id)) : live
  if (!pool.length) return NextResponse.json({ error: 'There are no questions for that topic yet.' }, { status: 404 })
  const ids = selectQuestions(pool, { subjects, count, shuffle: body.shuffle !== false, perSubject: mock ? mockCounts(subjects) : undefined, sections: mock })
  return issueTest(admin, uid, ids, subjects, minutes)
}

/** Loads the chosen questions (without answers), signs the test and sends it. */
async function issueTest(admin: ReturnType<typeof createAdminClient>, uid: string, picked: string[], subjects: Subject[], minutes: number) {
  // Questions on one passage sit together, as in the real exam.
  const ids = groupIds(picked)
  // Saved as the one subject, or 'mix' for two or more (the per-subject breakdown records which).
  const testSubject: TestSubject = subjects.length === 1 ? subjects[0] : 'mix'
  // Note: `answer` is deliberately not selected.
  const { data: rows, error: qErr } = await admin.from('questions').select('id, subject, source, question, options').in('id', ids)
  if (qErr || !rows) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  const byId = new Map(rows.map((r) => [r.id as string, r as PublicQuestion]))
  const questions = ids.map((id) => byId.get(id)).filter((q): q is PublicQuestion => Boolean(q)).map(withPassage)

  const startedAt = Date.now()
  const limitS = minutes * 60
  const token = signTestToken({ uid, subject: testSubject, ids: questions.map((q) => q.id), limitS, startedAt }, serverEnv.testTokenSecret())
  return NextResponse.json({ token, subject: testSubject, subjects, questions, limitS, startedAt }, { headers: { 'Cache-Control': 'no-store' } })
}

async function startMistakes(supabase: Awaited<ReturnType<typeof createClient>>, uid: string) {
  const all = await getMistakeIds(supabase).catch(() => null)
  if (!all) return NextResponse.json({ error: 'Could not load your mistakes.' }, { status: 500 })
  if (!all.length) return NextResponse.json({ error: 'No mistakes to retry. Nice work.' }, { status: 404 })
  const ids = shuffle(all).slice(0, MISTAKE_TEST_SIZE)
  const subjects = orderSubjects(ids.map((id) => subjectOfId(id)))
  // About 45 seconds a question, like the real exam, rounded up to whole minutes.
  return issueTest(createAdminClient(), uid, ids, subjects, Math.max(5, Math.ceil((ids.length * 45) / 60)))
}
