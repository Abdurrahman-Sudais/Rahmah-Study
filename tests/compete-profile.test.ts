import { describe, expect, it } from 'vitest'
import { challengeChoices, challengeLabel, challengeSubjects, champions, mixPool, streamOf, winRate } from '@/lib/compete'
import { SUBJECTS } from '@/lib/types'

describe('challenge subjects', () => {
  it('names a single-subject challenge', () => {
    expect(challengeLabel({ subject: 'physics', question_ids: ['phy-1'] })).toBe('Physics')
  })
  it('lists the subjects inside a mix, in the app order', () => {
    const c = { subject: 'mix', question_ids: ['eng-3', 'phy-1', 'chem-2', 'phy-9', 'eng-4'] }
    expect(challengeSubjects(c)).toEqual(['physics', 'chemistry', 'english'])
    expect(challengeLabel(c)).toBe('Mix: Physics, Chemistry & English')
  })
})

describe('mixPool and challengeChoices', () => {
  const all = [...SUBJECTS]
  it('uses the subjects both players take', () => {
    expect(mixPool(['english', 'physics', 'biology'], ['english', 'physics', 'government'], all)).toEqual(['physics', 'english'])
  })
  it('falls back to the opponent, then the challenger, then everything', () => {
    expect(mixPool(['biology'], ['government'], all)).toEqual(['government'])
    expect(mixPool(['biology'], null, all)).toEqual(['biology'])
    expect(mixPool(null, null, all)).toEqual(all)
  })
  it('offers only the opponent subjects, or all if they have not picked', () => {
    expect(challengeChoices(['crs', 'english'], all)).toEqual(['english', 'crs'])
    expect(challengeChoices(null, all)).toEqual(all)
  })
})

describe('profile bits', () => {
  it('works out the stream', () => {
    expect(streamOf(['english', 'mathematics', 'physics', 'chemistry', 'biology'])).toBe('Science')
    expect(streamOf(['english', 'literature', 'government', 'crs'])).toBe('Arts')
    expect(streamOf(['english', 'mathematics', 'economics', 'commerce', 'accounting'])).toBe('Commercial')
    expect(streamOf(['english'])).toBeNull()
    expect(streamOf(null)).toBeNull()
  })
  it('works out the win rate', () => {
    expect(winRate({ wins: 3, losses: 1, draws: 0 })).toBe(75)
    expect(winRate({ wins: 0, losses: 0, draws: 0 })).toBeNull()
  })
  it('gives the badge to everyone tied first with some XP', () => {
    expect([...champions([{ id: 'a', rank: 1, xp: 30 }, { id: 'b', rank: 1, xp: 30 }, { id: 'c', rank: 3, xp: 5 }])]).toEqual(['a', 'b'])
    expect(champions([{ id: 'a', rank: 1, xp: 0 }]).size).toBe(0)
  })
})
