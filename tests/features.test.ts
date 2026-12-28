import { describe, expect, it } from 'vitest'
import { isMockAttempt, isMockSet, mockCounts, MOCK_TOTAL, utmeScore } from '@/lib/mock'
import { selectQuestions, mulberry32, type BankItem } from '@/lib/selection'
import { questionsInTopic, topicOf, topicScores, weakTopics } from '@/lib/topics'
import { reportDue, reportMessage } from '@/lib/weekly-message'
import { isBookmarkItem, noteItem, questionItem } from '@/lib/bookmarks'
import type { Subject } from '@/lib/types'

describe('JAMB mock', () => {
  const subjects: Subject[] = ['english', 'biology', 'physics', 'chemistry']
  it('needs English plus exactly three', () => {
    expect(isMockSet(subjects)).toBe(true)
    expect(isMockSet(['biology', 'physics', 'chemistry', 'mathematics'])).toBe(false)
    expect(isMockSet(['english', 'biology'])).toBe(false)
  })
  it('picks 60 English and 40 of each other subject', () => {
    const bank: BankItem[] = subjects.flatMap((s) => Array.from({ length: 100 }, (_, i) => ({ id: `${s}-${i}`, subject: s })))
    const ids = selectQuestions(bank, { subjects, count: MOCK_TOTAL, shuffle: true, perSubject: mockCounts(subjects), rng: mulberry32(1) })
    expect(ids).toHaveLength(180)
    expect(ids.filter((id) => id.startsWith('english')).length).toBe(60)
    expect(ids.filter((id) => id.startsWith('physics')).length).toBe(40)
  })
  it('puts a mock in JAMB sections: English first, one block per subject', () => {
    const bank: BankItem[] = subjects.flatMap((s) => Array.from({ length: 100 }, (_, i) => ({ id: `${s}-${i}`, subject: s })))
    const ids = selectQuestions(bank, { subjects, count: MOCK_TOTAL, shuffle: true, perSubject: mockCounts(subjects), sections: true, rng: mulberry32(2) })
    const blocks = ids.map((id) => id.split('-')[0]).filter((s, i, a) => s !== a[i - 1])
    expect(blocks).toEqual(['english', 'biology', 'physics', 'chemistry'])
    expect(ids.slice(0, 60).map((id) => Number(id.split('-')[1]))).not.toEqual([...ids.slice(0, 60).map((id) => Number(id.split('-')[1]))].sort((a, b) => a - b))
  })

  it('scores out of 400 and recognises a saved mock', () => {
    const by = { english: { total: 60, correct: 45 }, biology: { total: 40, correct: 30 }, physics: { total: 40, correct: 20 }, chemistry: { total: 40, correct: 40 } }
    expect(utmeScore(by).total).toBe(75 + 75 + 50 + 100)
    expect(isMockAttempt({ total: 180, time_limit_s: 7200, by_subject: by })).toBe(true)
    expect(isMockAttempt({ total: 180, time_limit_s: 3600, by_subject: by })).toBe(false)
  })
})

describe('topics', () => {
  it('maps questions to notes topics', () => {
    const t = topicOf('phy-001')
    expect(t?.subject).toBe('physics')
    expect(questionsInTopic('physics', t!.order)).toContain('phy-001')
  })
  it('ranks the weakest topics and ignores thin data', () => {
    const ids = questionsInTopic('physics', topicOf('phy-001')!.order).slice(0, 6)
    const rows = ids.map((id, i) => ({ question_id: id, is_correct: i === 0 }))
    expect(topicScores(rows)[0].percent).toBe(17)
    expect(weakTopics(rows)).toHaveLength(1)
    expect(topicScores(rows.slice(0, 3))).toHaveLength(0)
  })
})

describe('weekly report', () => {
  it('is due on Sunday evening Nigeria time only', () => {
    expect(reportDue(new Date('2026-12-20T17:05:00Z'))).toBe(true) // Sunday 18:05 in Lagos
    expect(reportDue(new Date('2026-12-20T16:55:00Z'))).toBe(false)
    expect(reportDue(new Date('2026-12-21T17:05:00Z'))).toBe(false)
  })
  it('lists busiest students first', () => {
    const m = reportMessage([
      { name: 'Ada', tests: 0, seconds: 0, percent: null },
      { name: 'Tolu', tests: 2, seconds: 1800, percent: 70 },
    ])
    expect(m.title).toBe('Weekly report: 1 of 2 studied')
    expect(m.body.split('\n')[0]).toMatch(/^Tolu: 2 tests/)
    expect(m.body).toContain('Ada: no tests this week')
  })
})

describe('bookmarks', () => {
  it('accepts only question and notes items', () => {
    expect(isBookmarkItem(questionItem('phy-012'))).toBe(true)
    expect(isBookmarkItem(noteItem('computer_studies', 3))).toBe(true)
    expect(isBookmarkItem('x:drop table')).toBe(false)
  })
})
