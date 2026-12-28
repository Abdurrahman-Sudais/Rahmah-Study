// Fixture data mirroring the Figma frames (Tue 8 Dec 2026, evening, 6-day streak, Biology best 78% …).
// Used only by the dev preview route, never in production.
import questions from '@/questions.json'
import type { AttemptRow } from '@/lib/data'
import type { ReviewItem } from '@/components/test/ReviewRunner'
import { explanationsFor } from '@/lib/explanations'
import { MIX_SUBJECTS, SUBJECTS, type Choice, type PublicQuestion, type Subject } from '@/lib/types'

type Raw = { id: string; source: string; question: string; options: Record<Choice, string>; answer: Choice }
const bank = questions as unknown as Record<Subject, Raw[]>

export const TODAY = '2026-12-08'

/** 40-question UTME mix with bio-001 at position 12, as in the Figma CBT frame. */
export function mixQuestions(): (Raw & { subject: Subject })[] {
  const picked = MIX_SUBJECTS.flatMap((s) => bank[s].slice(s === 'biology' ? 1 : 0, s === 'biology' ? 11 : 10).map((q) => ({ ...q, subject: s })))
  const order = picked.filter((q) => q.id !== 'bio-001')
  order.splice(11, 0, { ...bank.biology[0], subject: 'biology' })
  return order.slice(0, 40)
}

export function testFixture() {
  const qs = mixQuestions()
  const answered = [1, 2, 3, 4, 6, 7, 8, 10, 11, 13, 14, 17, 20, 21]
  const answers: Record<string, Choice> = {}
  answered.forEach((n) => (answers[qs[n - 1].id] = qs[n - 1].answer))
  answers[qs[11].id] = 'C'
  return {
    token: 'preview',
    subject: 'mix' as const,
    questions: qs.map(({ answer: _a, ...q }) => q as PublicQuestion),
    limitS: 1800,
    clientStartedAt: Date.now() - (1800 - (18 * 60 + 42)) * 1000,
    answers,
    current: 11,
  }
}

/** A JAMB mock in sections: English first, then three subjects, some answered. */
export function mockTestFixture() {
  const subjects: Subject[] = ['english', 'biology', 'physics', 'chemistry']
  const qs = subjects.flatMap((s) => bank[s].slice(0, s === 'english' ? 20 : 12).map((q) => ({ ...q, subject: s })))
  const answers: Record<string, Choice> = {}
  qs.forEach((q, i) => {
    if (i < 14 || (i >= 20 && i < 25)) answers[q.id] = q.answer
  })
  return {
    token: 'preview',
    subject: 'mix' as const,
    subjects,
    questions: qs.map(({ answer: _a, ...q }) => q as PublicQuestion),
    limitS: 7200,
    clientStartedAt: Date.now() - 41 * 60 * 1000,
    answers,
    current: 22,
  }
}

export async function reviewFixture(): Promise<ReviewItem[]> {
  const wrong = new Set([3, 7, 12, 18, 25, 29, 33])
  const skipped = new Set([36, 39])
  const qs = mixQuestions()
  const explained = await explanationsFor(qs.map((q) => q.id))
  return qs.map((q, i) => {
    const n = i + 1
    const other = (['A', 'B', 'C', 'D'] as Choice[]).find((c) => c !== q.answer)!
    const chosen: Choice | null = skipped.has(n) ? null : wrong.has(n) ? (n === 12 ? 'B' : other) : q.answer
    return { id: q.id, subject: q.subject, source: q.source, question: q.question, options: q.options, answer: q.answer, chosen, explanation: explained[q.id] }
  })
}

const row = (id: string, subject: AttemptRow['subject'], day: string, time: string, by: AttemptRow['by_subject'], duration = 1458): AttemptRow => {
  const total = Object.values(by).reduce((a, b) => a + (b?.total ?? 0), 0)
  const correct = Object.values(by).reduce((a, b) => a + (b?.correct ?? 0), 0)
  const iso = `${day}T${time}:00+01:00`
  return { id, subject, total, correct, duration_s: duration, time_limit_s: 1800, by_subject: by, started_at: iso, created_at: iso }
}

export const resultsFixture = row('r1', 'mix', TODAY, '19:42', {
  biology: { total: 10, correct: 9 },
  physics: { total: 10, correct: 7 },
  chemistry: { total: 10, correct: 6 },
  english: { total: 10, correct: 9 },
})

export const attemptsFixture: AttemptRow[] = [
  resultsFixture,
  row('r2', 'chemistry', '2026-12-07', '20:10', { chemistry: { total: 20, correct: 9 } }),
  row('r3', 'english', '2026-12-06', '18:05', { english: { total: 40, correct: 31 } }),
  row('r4', 'mix', '2026-12-05', '21:30', { physics: { total: 10, correct: 6 }, chemistry: { total: 10, correct: 5 } }),
  row('r5', 'mix', '2026-12-04', '19:00', { biology: { total: 5, correct: 3 }, physics: { total: 5, correct: 3 }, chemistry: { total: 5, correct: 2 }, english: { total: 5, correct: 4 } }),
  row('r6', 'biology', '2026-12-03', '17:45', { biology: { total: 20, correct: 13 } }),
  row('r7', 'chemistry', '2026-12-01', '20:20', { chemistry: { total: 20, correct: 10 } }),
  row('r8', 'biology', '2026-11-28', '16:00', { biology: { total: 40, correct: 30 } }),
]

/** Questions per subject for the preview pages (the real app counts the database). */
export const PREVIEW_COUNTS = Object.fromEntries(SUBJECTS.map((s) => [s, bank[s]?.length ?? 0])) as Record<Subject, number>

export const bestFixture: Record<Subject, number | null> = { biology: 78, physics: 62, chemistry: 55, english: 81, computer_studies: null, mathematics: null, economics: 64, government: null, literature: null, commerce: null, accounting: null, geography: null, crs: null, irs: null, civic_education: null }

/** Questions that come with a diagram, one or two per subject: for checking how pictures look on a phone. */
const DIAGRAMS = ['phy-702', 'chem-714', 'math-739', 'geo-722', 'eco-707', 'acc-706', 'math-790', 'chem-738']
export function diagramQuestions(): (Raw & { subject: Subject })[] {
  return DIAGRAMS.map((id) => {
    const subject = (Object.keys(bank) as Subject[]).find((s) => bank[s].some((q) => q.id === id))!
    return { ...bank[subject].find((q) => q.id === id)!, subject }
  })
}
export function diagramTestFixture(current: number) {
  const qs = diagramQuestions()
  return {
    token: 'preview',
    subject: 'mix' as const,
    questions: qs.map(({ answer: _a, ...q }) => q as PublicQuestion),
    limitS: 1800,
    clientStartedAt: Date.now() - 300 * 1000,
    answers: {} as Record<string, Choice>,
    current,
  }
}
export async function diagramReviewFixture(): Promise<ReviewItem[]> {
  const qs = diagramQuestions()
  const explained = await explanationsFor(qs.map((q) => q.id))
  return qs.map((q, i) => {
    const other = (['A', 'B', 'C', 'D'] as Choice[]).find((c) => c !== q.answer)!
    return { id: q.id, subject: q.subject, source: q.source, question: q.question, options: q.options, answer: q.answer, chosen: i % 2 ? other : q.answer, explanation: explained[q.id] }
  })
}

const SAMPLE_PASSAGE = {
  id: 'dev-p1',
  title: 'Read the passage and answer the questions that follow.',
  text: 'Every evening at six, the generators on Adewale Street start up one after another. The noise is so familiar that children do their homework through it and old men argue over draughts without raising their voices.\n\nLast year a few shop owners clubbed together to buy solar panels. At first their neighbours laughed, saying the sun was for drying pepper, not for running freezers. By December the laughter had stopped. The solar shops stayed open later, their drinks were colder, and they no longer queued for fuel.\n\nNot everyone is convinced. Panels are costly, and batteries must be replaced every few years. Still, the street is noticeably quieter on Sundays now, and more than one generator has been sold.',
}
const SAMPLE_CLOZE = {
  id: 'dev-p2',
  title: 'In the passage below, the numbered gaps have been left blank. Choose the option that best fills each gap.',
  text: 'Our school farm was (1) ____ in 1998 by a group of teachers who believed that students should learn where food comes from. Every term, each class is (2) ____ a plot, and the best plot wins a prize at the end of the year.\n\nThe work is hard, (3) ____ most students enjoy it. They learn to (4) ____ the soil, plant at the right time and keep pests away.',
}

/** A test whose current question is on a comprehension passage (or a cloze gap). */
export function passageTestFixture(cloze = false) {
  const t = testFixture()
  const passage = cloze ? SAMPLE_CLOZE : SAMPLE_PASSAGE
  const q = t.questions[t.current]
  t.questions[t.current] = cloze
    ? { ...q, subject: 'english', source: 'Practice', question: 'Gap 3', options: { A: 'so', B: 'but', C: 'because', D: 'unless' }, passage }
    : { ...q, subject: 'english', source: 'Practice', question: 'The neighbours laughed at first because they', options: { A: 'thought solar power was not useful', B: 'disliked the shop owners', C: 'preferred colder drinks', D: 'could not afford fuel' }, passage }
  return t
}

/** A maths question written in LaTeX, on the test screen. */
export function mathTestFixture() {
  const t = testFixture()
  const q = t.questions[t.current]
  t.questions[t.current] = {
    ...q,
    subject: 'mathematics',
    source: 'JAMB 2019',
    question: 'Simplify \\(\\dfrac{\\sqrt{2}+\\sqrt{3}}{\\sqrt{2}-\\sqrt{3}}\\) and find \\(x\\) if \\(27^{x+2} \\div 9^{x+1} = 3^{2x}\\).',
    options: { A: '\\(-5-2\\sqrt{6}\\)', B: '\\(-5+3\\sqrt{2}\\)', C: '\\(5-2\\sqrt{3}\\)', D: '\\(\\dfrac{5}{2}+2\\sqrt{6}\\)' },
  }
  return t
}

/** Review of a few maths and physics questions, each answered wrongly, so the worked explanations show. */
export async function mathReviewFixture(): Promise<ReviewItem[]> {
  const all = questions as unknown as Record<string, (Raw & { id: string; source: string })[]>
  const pick = ['math-011', 'math-021', 'phy-168'].map((id) => [...all.mathematics, ...all.physics].find((q) => q.id === id)!)
  const explained = await explanationsFor(pick.map((q) => q.id))
  return pick.map((q) => {
    const chosen = (['A', 'B', 'C', 'D'] as Choice[]).find((c) => c !== q.answer)!
    return { id: q.id, subject: (q.id.startsWith('phy') ? 'physics' : 'mathematics') as Subject, source: q.source, question: q.question, options: q.options, answer: q.answer as Choice, chosen, explanation: explained[q.id] }
  })
}
