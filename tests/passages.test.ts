import { describe, expect, it } from 'vitest'
import { gapNumber, groupByPassage } from '@/lib/passage-order'

describe('passages', () => {
  it('keeps a passage’s questions together, in order, where the first was picked', () => {
    const of: Record<string, string> = { p3: 'X', p1: 'X', p2: 'X', c2: 'Y', c1: 'Y' }
    const got = groupByPassage(['a', 'p3', 'b', 'c2', 'p1', 'c', 'c1', 'p2'], (id) => of[id], (x, y) => x.localeCompare(y))
    expect(got).toEqual(['a', 'p1', 'p2', 'p3', 'b', 'c1', 'c2', 'c'])
  })
  it('reads the gap number of a cloze question', () => {
    expect(gapNumber('Gap 7')).toBe(7)
    expect(gapNumber('Choose the gap')).toBeNull()
  })
})
