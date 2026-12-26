import { describe, expect, it } from 'vitest'
import { cleanName, initialOf } from '@/lib/names'

describe('initialOf', () => {
  it('turns styled letters into a plain initial', () => {
    expect(initialOf('𝑺𝒉𝒊𝒍𝒐𝒉')).toBe('S')
    expect(initialOf('𝐀𝐝𝐚')).toBe('A')
  })
  it('handles plain names, spaces, emoji and empty names', () => {
    expect(initialOf('rahmah')).toBe('R')
    expect(initialOf('  ada')).toBe('A')
    expect(initialOf('👩🏾‍🎓 Ada')).toBe('👩🏾‍🎓')
    expect(initialOf('')).toBe('?')
  })
})

describe('cleanName', () => {
  it('never cuts a styled letter in half', () => {
    const long = '𝑺'.repeat(50)
    expect(Array.from(cleanName(long))).toHaveLength(40)
    expect(cleanName(long)).not.toMatch(/[\uD800-\uDBFF]$/)
  })
})
