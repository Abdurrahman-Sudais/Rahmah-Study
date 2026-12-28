import map from '@/data/question-topics.json'
import { isSubject, type Subject } from './types'

const PREFIX: Record<string, Subject> = { bio: 'biology', phy: 'physics', chem: 'chemistry', eng: 'english', cs: 'computer_studies', math: 'mathematics', eco: 'economics', gov: 'government', lit: 'literature', com: 'commerce', acc: 'accounting', geo: 'geography', crs: 'crs', irs: 'irs', civ: 'civic_education' }
const Q = map.q as Record<string, number>
const TITLES = map.titles as Partial<Record<Subject, Record<string, string>>>

export interface TopicRef {
  subject: Subject
  order: number
  title: string
}

/** Which notes topic a question belongs to (matched once, offline, from its wording). Undefined if unsure. */
export function topicOf(questionId: string): TopicRef | undefined {
  const order = Q[questionId]
  const subject = PREFIX[questionId.slice(0, questionId.lastIndexOf('-'))]
  const title = subject && TITLES[subject]?.[String(order)]
  return order && title ? { subject, order, title } : undefined
}

export function topicTitle(subject: Subject, order: number): string | undefined {
  return TITLES[subject]?.[String(order)]
}

/** Every question id in one topic: for "Practise this topic". */
export function questionsInTopic(subject: Subject, order: number): string[] {
  return Object.keys(Q).filter((id) => Q[id] === order && PREFIX[id.slice(0, id.lastIndexOf('-'))] === subject)
}

export interface TopicScore extends TopicRef {
  answered: number
  correct: number
  percent: number
}

/**
 * A student's accuracy per topic, from every answer they've given, weakest first. Topics with fewer than
 * `minAnswered` answers are left out: two wrong answers aren't a pattern.
 */
export function topicScores(rows: readonly { question_id: string; is_correct: boolean }[], minAnswered = 5): TopicScore[] {
  const acc = new Map<string, TopicScore>()
  for (const r of rows) {
    const t = topicOf(r.question_id)
    if (!t) continue
    const key = `${t.subject}:${t.order}`
    const s = acc.get(key) ?? { ...t, answered: 0, correct: 0, percent: 0 }
    s.answered++
    if (r.is_correct) s.correct++
    acc.set(key, s)
  }
  return [...acc.values()]
    .filter((s) => s.answered >= minAnswered)
    .map((s) => ({ ...s, percent: Math.round((s.correct / s.answered) * 100) }))
    .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
}

/** The topics to work on: below 60%, at most `limit`. */
export function weakTopics(rows: readonly { question_id: string; is_correct: boolean }[], limit = 3): TopicScore[] {
  return topicScores(rows).filter((t) => t.percent < 60).slice(0, limit)
}

export const parseTopic = (subject: unknown, order: unknown) => {
  const n = Number(order)
  return isSubject(subject) && Number.isInteger(n) && topicTitle(subject, n) ? { subject, order: n } : null
}
