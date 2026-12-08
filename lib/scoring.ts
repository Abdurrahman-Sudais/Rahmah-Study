import { isChoice, SUBJECTS, type AnswerKeyQuestion, type Choice, type Subject } from './types'

export interface ScoredItem {
  questionId: string
  chosen: Choice | null
  isCorrect: boolean
}

export interface ScoreResult {
  total: number
  correct: number
  wrong: number
  skipped: number
  percent: number
  bySubject: Partial<Record<Subject, { total: number; correct: number }>>
  items: ScoredItem[]
}

export function percent(correct: number, total: number): number {
  return total > 0 ? Math.round((correct / total) * 100) : 0
}

/**
 * Score a submission against the answer key. Runs on the server only.
 * Anything that isn't A–D (missing, null, "E", a number…) counts as skipped. Answers for questions
 * that aren't in the test are ignored.
 */
export function scoreAttempt(key: readonly AnswerKeyQuestion[], answers: Readonly<Record<string, unknown>>): ScoreResult {
  const bySubject: ScoreResult['bySubject'] = {}
  const items: ScoredItem[] = []
  let correct = 0
  let skipped = 0
  for (const q of key) {
    const raw = answers[q.id]
    const chosen = isChoice(raw) ? raw : null
    const isCorrect = chosen !== null && chosen === q.answer
    if (chosen === null) skipped++
    if (isCorrect) correct++
    const s = (bySubject[q.subject] ??= { total: 0, correct: 0 })
    s.total++
    if (isCorrect) s.correct++
    items.push({ questionId: q.id, chosen, isCorrect })
  }
  const total = key.length
  return { total, correct, wrong: total - correct - skipped, skipped, percent: percent(correct, total), bySubject, items }
}

/** Average % per subject across attempts' per-subject rows; subjects with no data are omitted. */
export function subjectAverages(rows: readonly { subject: Subject; total: number; correct: number }[]) {
  const acc = new Map<Subject, { total: number; correct: number }>()
  for (const r of rows) {
    const a = acc.get(r.subject) ?? { total: 0, correct: 0 }
    a.total += r.total
    a.correct += r.correct
    acc.set(r.subject, a)
  }
  return SUBJECTS.filter((s) => acc.has(s)).map((s) => ({ subject: s, percent: percent(acc.get(s)!.correct, acc.get(s)!.total), answered: acc.get(s)!.total }))
}

/** Weakest subject = lowest average, ignoring subjects with fewer than `minQuestions` answered. */
export function weakestSubject(avgs: ReturnType<typeof subjectAverages>, minQuestions = 10) {
  const eligible = avgs.filter((a) => a.answered >= minQuestions)
  if (eligible.length === 0) return null
  return eligible.reduce((lo, a) => (a.percent < lo.percent ? a : lo))
}
