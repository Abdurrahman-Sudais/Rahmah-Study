import { describe, expect, it } from 'vitest'
import { hasMath, splitMath } from '@/lib/math-text'
import { whySteps } from '@/lib/why-steps'

describe('maths in text', () => {
  it('splits inline and display maths from the words around them', () => {
    expect(splitMath('Solve \\(x^2 = 4\\). Then \\[y = \\dfrac{1}{2}\\]')).toEqual([
      { kind: 'text', value: 'Solve ' },
      { kind: 'math', value: 'x^2 = 4', display: false },
      { kind: 'text', value: '. Then ' },
      { kind: 'math', value: 'y = \\dfrac{1}{2}', display: true },
    ])
  })
  it('leaves prices and plain text alone', () => {
    expect(hasMath('It costs $5 and $10.')).toBe(false)
    expect(splitMath('It costs $5.')).toEqual([{ kind: 'text', value: 'It costs $5.' }])
  })
  it('never splits a worked step inside maths', () => {
    const steps = whySteps('First, \\(x = 2. Then y\\) is found. Next, add them.', true)
    expect(steps).toEqual(['First, \\(x = 2. Then y\\) is found.', 'Next, add them.'])
  })
})
