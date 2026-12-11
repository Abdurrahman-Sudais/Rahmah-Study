import { describe, expect, it } from 'vitest'
import { bankCounts, buildOfflineTest, markOffline, resultAsAttempt, type Bank, type BankQuestion } from '@/lib/offline'
import { mulberry32 } from '@/lib/selection'
import { SUBJECTS, type Subject } from '@/lib/types'
import questions from '../questions.json'

type Raw = Omit<BankQuestion, 'subject'>
const raw = questions as unknown as Partial<Record<Subject, Raw[]>>
const bank: Bank = {
  savedAt: 0,
  questions: SUBJECTS.flatMap((s) => (raw[s] ?? []).map((q) => ({ id: q.id, subject: s, source: q.source, question: q.question, options: q.options, answer: q.answer }))),
}

describe('offline tests', () => {
  it('builds a test from the phone bank, split across the chosen subjects', () => {
    const t = buildOfflineTest(bank, { subjects: ['physics', 'chemistry'], count: 20, shuffle: true, rng: mulberry32(1) })!
    expect(t.subject).toBe('mix')
    expect(t.subjects).toEqual(['physics', 'chemistry'])
    expect(t.questions).toHaveLength(20)
    expect(t.questions.filter((q) => q.subject === 'physics')).toHaveLength(10)
  })

  it('never puts the answers in the test the screen gets', () => {
    const t = buildOfflineTest(bank, { subjects: ['biology'], count: 20, shuffle: true, rng: mulberry32(2) })!
    expect(t.subject).toBe('biology')
    expect(t.questions.every((q) => !('answer' in q))).toBe(true)
  })

  it('returns nothing when the bank has no questions for the subjects', () => {
    expect(buildOfflineTest({ savedAt: 0, questions: [] }, { subjects: ['biology'], count: 20, shuffle: true })).toBeNull()
  })

  it('marks on the phone exactly like the server: right, wrong and skipped', () => {
    const t = buildOfflineTest(bank, { subjects: ['english'], count: 20, shuffle: false, rng: mulberry32(3) })!
    const ids = t.questions.map((q) => q.id)
    const key = new Map(bank.questions.map((q) => [q.id, q.answer]))
    const answers: Record<string, string> = {}
    ids.slice(0, 10).forEach((id) => (answers[id] = key.get(id)!)) // 10 right
    ids.slice(10, 15).forEach((id) => (answers[id] = key.get(id) === 'A' ? 'B' : 'A')) // 5 wrong, 5 skipped
    const s = markOffline(bank, ids, answers)
    expect(s).toMatchObject({ total: 20, correct: 10, wrong: 5, skipped: 5, percent: 50 })
    expect(s.bySubject).toEqual({ english: { total: 20, correct: 10 } })
  })

  it('counts questions per subject on the phone', () => {
    expect(bankCounts(bank).physics).toBe(raw.physics!.length)
    expect(bankCounts(null).physics).toBe(0)
  })

  it('shows a local result in the Results screen shape', () => {
    const a = resultAsAttempt({ localId: 'abc123', subject: 'physics', subjects: ['physics'], ids: [], answers: {}, durationS: 600, limitS: 1800, startedAt: 0, createdAt: 1000, total: 20, correct: 15, bySubject: { physics: { total: 20, correct: 15 } } })
    expect(a).toMatchObject({ id: 'abc123', subject: 'physics', total: 20, correct: 15, duration_s: 600, time_limit_s: 1800 })
  })
})
