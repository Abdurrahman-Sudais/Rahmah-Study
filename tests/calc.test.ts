import { describe, expect, it } from 'vitest'
import { calcStep, calculate, type CalcState } from '@/lib/calc'

const run = (keys: string[]) => keys.reduce<CalcState>((st, k) => calcStep(st, k), { expr: '', result: null })
const value = (src: string) => {
  const r = calculate(src)
  return r.ok ? r.value : `error: ${r.error}`
}

describe('test calculator', () => {
  it('does the order of operations', () => {
    expect(value('2+3×4')).toBe('14')
    expect(value('(2+3)×4')).toBe('20')
    expect(value('10−4−3')).toBe('3')
    expect(value('12÷4÷3')).toBe('1')
    expect(value('−3²')).toBe('−9')
  })
  it('handles roots, squares, percent and decimals', () => {
    expect(value('√16+3²')).toBe('13')
    expect(value('2√9')).toBe('6')
    expect(value('50%×80')).toBe('40')
    expect(value('0.1+0.2')).toBe('0.3')
    expect(value('1÷3')).toBe('0.3333333333')
    expect(value('(2+3')).toBe('5')
  })
  it('explains a sum it cannot do', () => {
    expect(value('5÷0')).toBe('error: Can’t divide by 0')
    expect(value('√(−4)')).toBe('error: No square root of a negative')
    expect(value('3++')).toMatch(/^error/)
  })
  it('carries the answer on after equals, or starts fresh', () => {
    expect(run(['6', '×', '7', '=']).result?.value).toBe('42')
    expect(run(['6', '×', '7', '=', '+', '1', '=']).result?.value).toBe('43')
    expect(run(['6', '×', '7', '=', '2']).expr).toBe('2')
    expect(run(['1', '2', '⌫']).expr).toBe('1')
    expect(run(['9', 'x²', '=']).result?.value).toBe('81')
  })
})
