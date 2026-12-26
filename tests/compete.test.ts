import { describe, expect, it } from 'vitest'
import { challengeSeconds, grade, outcome, rankRows, timing, weekStartIso, CHALLENGE } from '@/lib/compete'

describe('compete', () => {
  it('more right answers wins; the same score is a draw whatever the time', () => {
    expect(outcome({ score: 4, timeS: 80 }, { score: 3, timeS: 10 })).toBe('challenger')
    expect(outcome({ score: 3, timeS: 50 }, { score: 3, timeS: 40 })).toBe('draw')
    expect(outcome({ score: 3, timeS: 40 }, { score: 3, timeS: 40 })).toBe('draw')
  })

  it('grades only real answers to the challenge questions', () => {
    const key = new Map([['a', 'A'], ['b', 'B'], ['c', 'C']])
    const r = grade(['a', 'b', 'c'], key, { a: 'A', b: 'C', c: 'E', z: 'A' })
    expect(r.score).toBe(1)
    expect(r.picked).toEqual({ a: 'A', b: 'C' })
    expect(grade(['a'], key, null).score).toBe(0)
  })

  it('caps the time and spots late answers', () => {
    const start = new Date('2026-12-25T10:00:00Z')
    expect(timing(start, new Date('2026-12-25T10:00:30Z'))).toEqual({ timeS: 30, late: false })
    expect(timing(start, new Date(start.getTime() + (CHALLENGE.seconds + 5) * 1000)).late).toBe(false)
    expect(timing(start, new Date(start.getTime() + (CHALLENGE.seconds + 60) * 1000))).toEqual({ timeS: CHALLENGE.seconds, late: true })
  })

  it('gives calculation subjects more time', () => {
    expect(challengeSeconds('mathematics')).toBeGreaterThan(challengeSeconds('english'))
    expect(challengeSeconds('physics')).toBeGreaterThan(challengeSeconds('biology'))
    expect(challengeSeconds('unknown')).toBe(CHALLENGE.seconds)
    const start = new Date('2026-12-25T10:00:00Z')
    expect(timing(start, new Date(start.getTime() + 170_000), challengeSeconds('mathematics')).late).toBe(false)
  })

  it('weeks start on Monday, Lagos time', () => {
    expect(weekStartIso(new Date('2026-12-25T12:00:00Z'))).toBe('2026-12-21T00:00:00+01:00') // a Friday
    expect(weekStartIso(new Date('2026-12-20T23:30:00Z'))).toBe('2026-12-21T00:00:00+01:00') // already Monday in Lagos
  })

  it('ranks by XP with shared ranks for ties', () => {
    const r = rankRows([
      { name: 'B', xp: 10 },
      { name: 'A', xp: 30 },
      { name: 'C', xp: 10 },
      { name: 'D', xp: 5 },
    ])
    expect(r.map((x) => [x.name, x.rank])).toEqual([['A', 1], ['B', 2], ['C', 2], ['D', 4]])
  })
})
