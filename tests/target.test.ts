import { describe, expect, it } from 'vitest'
import { parseTarget, targetProgress } from '@/lib/target'

const mock = (created_at: string, eng: number, bio: number, phy: number, chem: number) => ({
  total: 180,
  time_limit_s: 7200,
  created_at,
  by_subject: { english: { total: 60, correct: eng }, biology: { total: 40, correct: bio }, physics: { total: 40, correct: phy }, chemistry: { total: 40, correct: chem } },
})

describe('target score', () => {
  it('compares the best mock with the target and names the weakest subject of the latest', () => {
    const p = targetProgress(280, [
      mock('2026-12-01T10:00:00Z', 45, 30, 20, 28), // 75 + 75 + 50 + 70 = 270
      mock('2026-12-08T10:00:00Z', 42, 28, 16, 26), // 70 + 70 + 40 + 65 = 245 (latest)
      { total: 20, time_limit_s: 900, created_at: '2026-12-09T10:00:00Z', by_subject: { physics: { total: 20, correct: 20 } } }, // not a mock
    ])
    expect(p).toEqual({ target: 280, best: 270, latest: 245, toGo: 10, focus: { subject: 'physics', score: 40 } })
  })
  it('waits for a first mock, and stops counting once the target is reached', () => {
    expect(targetProgress(250, []).best).toBeNull()
    expect(targetProgress(250, [mock('2026-12-01T10:00:00Z', 60, 40, 40, 40)]).toGo).toBe(0)
  })
  it('reads the form', () => {
    expect(parseTarget('280')).toBe(280)
    expect(parseTarget(' ')).toBeNull()
    expect(parseTarget('401')).toBeUndefined()
    expect(parseTarget('25.5')).toBeUndefined()
  })
})
