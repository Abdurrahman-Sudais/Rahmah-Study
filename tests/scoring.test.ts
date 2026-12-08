import { describe, expect, it } from 'vitest'
import { percent, scoreAttempt, subjectAverages, weakestSubject } from '@/lib/scoring'
import type { AnswerKeyQuestion } from '@/lib/types'

const key: AnswerKeyQuestion[] = [
  { id: 'bio-1', subject: 'biology', answer: 'C' },
  { id: 'bio-2', subject: 'biology', answer: 'B' },
  { id: 'phy-1', subject: 'physics', answer: 'A' },
  { id: 'eng-1', subject: 'english', answer: 'D' },
]

describe('scoreAttempt', () => {
  it('counts correct, wrong and skipped', () => {
    const r = scoreAttempt(key, { 'bio-1': 'C', 'bio-2': 'A', 'phy-1': 'A' })
    expect(r).toMatchObject({ total: 4, correct: 2, wrong: 1, skipped: 1, percent: 50 })
  })

  it('breaks the score down per subject', () => {
    const r = scoreAttempt(key, { 'bio-1': 'C', 'bio-2': 'B', 'eng-1': 'A' })
    expect(r.bySubject).toEqual({
      biology: { total: 2, correct: 2 },
      physics: { total: 1, correct: 0 },
      english: { total: 1, correct: 0 },
    })
  })

  it('treats anything that is not A–D as skipped, not wrong', () => {
    const r = scoreAttempt(key, { 'bio-1': 'E', 'bio-2': 'b', 'phy-1': 1, 'eng-1': null })
    expect(r).toMatchObject({ correct: 0, wrong: 0, skipped: 4 })
    expect(r.items.every((i) => i.chosen === null && !i.isCorrect)).toBe(true)
  })

  it('ignores answers for questions that are not in the test', () => {
    const r = scoreAttempt(key, { 'not-in-test': 'A', 'bio-1': 'C' })
    expect(r.total).toBe(4)
    expect(r.correct).toBe(1)
    expect(r.items.map((i) => i.questionId)).toEqual(['bio-1', 'bio-2', 'phy-1', 'eng-1'])
  })

  it('keeps the item order of the test', () => {
    const r = scoreAttempt(key, {})
    expect(r.items.map((i) => i.questionId)).toEqual(key.map((k) => k.id))
  })

  it('handles an empty test', () => {
    expect(scoreAttempt([], {})).toMatchObject({ total: 0, correct: 0, percent: 0 })
  })

  it('scores 31/40 as 78% (the Results design)', () => {
    expect(percent(31, 40)).toBe(78)
  })
})

describe('subject averages and weakest subject', () => {
  const rows = [
    { subject: 'biology' as const, total: 10, correct: 9 },
    { subject: 'biology' as const, total: 10, correct: 5 },
    { subject: 'chemistry' as const, total: 20, correct: 10 },
    { subject: 'physics' as const, total: 4, correct: 0 },
  ]
  it('averages over all answered questions, not over tests', () => {
    expect(subjectAverages(rows)).toEqual([
      { subject: 'biology', percent: 70, answered: 20 },
      { subject: 'physics', percent: 0, answered: 4 },
      { subject: 'chemistry', percent: 50, answered: 20 },
    ])
  })
  it('ignores subjects with too few questions when picking the weakest', () => {
    expect(weakestSubject(subjectAverages(rows))?.subject).toBe('chemistry')
    expect(weakestSubject(subjectAverages(rows), 1)?.subject).toBe('physics')
    expect(weakestSubject([], 1)).toBeNull()
  })
})
