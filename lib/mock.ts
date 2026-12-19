import { SUBJECTS, type Subject } from './types'

/** A full JAMB UTME mock: Use of English plus three subjects, 180 questions in 2 hours, scored out of 400. */
export const MOCK = { englishCount: 60, otherCount: 40, minutes: 120, others: 3 } as const
export const MOCK_TOTAL = MOCK.englishCount + MOCK.otherCount * MOCK.others

/** English plus exactly three other subjects. */
export function isMockSet(subjects: readonly Subject[]): boolean {
  return subjects.includes('english') && subjects.length === MOCK.others + 1
}

export function mockCounts(subjects: readonly Subject[]): Partial<Record<Subject, number>> {
  return Object.fromEntries(subjects.map((s) => [s, s === 'english' ? MOCK.englishCount : MOCK.otherCount]))
}

type BySubject = Partial<Record<Subject, { total: number; correct: number }>> | null | undefined

/** A saved test is a mock if it has the mock's exact shape (no separate column needed). */
export function isMockAttempt(a: { total: number; time_limit_s?: number | null; by_subject?: BySubject }): boolean {
  const b = a.by_subject ?? {}
  const keys = SUBJECTS.filter((s) => b[s])
  return (
    a.total === MOCK_TOTAL &&
    a.time_limit_s === MOCK.minutes * 60 &&
    keys.length === MOCK.others + 1 &&
    b.english?.total === MOCK.englishCount &&
    keys.every((s) => s === 'english' || b[s]!.total === MOCK.otherCount)
  )
}

/** JAMB scores each subject out of 100 and adds them: 400 in all. */
export function utmeScore(by: BySubject): { total: number; parts: { subject: Subject; score: number }[] } {
  const parts = SUBJECTS.filter((s) => by?.[s]).map((s) => ({ subject: s, score: Math.round((by![s]!.correct / by![s]!.total) * 100) }))
  return { total: parts.reduce((n, p) => n + p.score, 0), parts }
}

/** What a score out of 400 usually means for admission. */
export function utmeBand(score: number): string {
  if (score >= 300) return 'Excellent. Competitive for most courses, including Medicine and Law.'
  if (score >= 250) return 'Strong. Enough for most courses at most universities.'
  if (score >= 200) return 'Good. Above many cut-off marks; push higher for competitive courses.'
  if (score >= 160) return 'Around the usual minimum. Keep practising to get safely above it.'
  return 'Below most cut-off marks for now. Focus on your weakest subject first.'
}
