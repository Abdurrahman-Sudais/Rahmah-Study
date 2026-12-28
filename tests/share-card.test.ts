import { describe, expect, it } from 'vitest'
import { shareFileName, shareText } from '@/lib/share-card'

const base = { name: 'Rahmah', label: 'Biology', correct: 41, total: 50, date: '28 December 2026' }

describe('share card', () => {
  it('writes a plain message with the score and link', () => {
    expect(shareText(base, 'Prep Room', 'https://x.app')).toBe('I scored 82% in Biology (41/50) on Prep Room. Can you beat it? https://x.app')
  })
  it('uses the score out of 400 for a mock', () => {
    expect(shareText({ ...base, label: 'JAMB mock', utme: 268 }, 'Prep Room', 'https://x.app')).toContain('268/400 in a JAMB mock')
  })
  it('makes a tidy file name', () => {
    expect(shareFileName({ ...base, label: 'English, Physics' }, 'Prep Room')).toBe('prep-room-english-physics-82.png')
  })
})
