import { describe, expect, it } from 'vitest'
import { mistakeIds } from '@/lib/mistakes'

const times = new Map([
  ['t1', '2026-12-01T10:00:00Z'],
  ['t2', '2026-12-05T10:00:00Z'],
  ['t3', '2026-12-09T10:00:00Z'],
])

describe('my mistakes', () => {
  it('keeps questions still wrong, newest first, and drops ones put right later', () => {
    const rows = [
      { attempt_id: 't1', question_id: 'bio-1', is_correct: false },
      { attempt_id: 't2', question_id: 'bio-1', is_correct: true }, // put right
      { attempt_id: 't1', question_id: 'phy-2', is_correct: false },
      { attempt_id: 't3', question_id: 'chem-3', is_correct: false },
      { attempt_id: 't1', question_id: 'eng-4', is_correct: true },
      { attempt_id: 't3', question_id: 'eng-4', is_correct: false }, // got it wrong again
    ]
    expect(mistakeIds(rows, times)).toEqual(['chem-3', 'eng-4', 'phy-2'])
  })
  it('ignores answers from tests it cannot date', () => {
    expect(mistakeIds([{ attempt_id: 'gone', question_id: 'x-1', is_correct: false }], times)).toEqual([])
  })
})

describe('retired questions', () => {
  it('never offers a retired duplicate as a mistake', () => {
    const times = new Map([['t1', '2026-12-01T10:00:00Z']])
    expect(mistakeIds([{ question_id: 'math-192', is_correct: false, attempt_id: 't1' }, { question_id: 'math-043', is_correct: false, attempt_id: 't1' }], times)).toEqual(['math-043'])
  })
})
