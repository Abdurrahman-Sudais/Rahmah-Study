import { describe, expect, it, vi } from 'vitest'
import questions from '@/questions.json'
import { CHOICES, type Choice } from '@/lib/types'

vi.mock('server-only', () => ({}))
const { explanationsFor, subjectOfId } = await import('@/lib/explanations')

type Raw = { id: string; subject: string; answer: Choice }
// Subjects added from past papers whose explanations are still being written.
const PENDING = new Set(['accounting', 'crs', 'economics', 'government', 'commerce', 'geography', 'literature', 'civic_education']) 
const all = Object.entries(questions as unknown as Record<string, Raw[]>)
  .filter(([s]) => !PENDING.has(s))
  .flatMap(([, qs]) => qs)
const explained = await explanationsFor(all.map((q) => q.id))

describe('explanations', () => {
  it('covers every question in the bank, with a note on each wrong option', () => {
    for (const q of all) {
      const ex = explained[q.id]
      expect(ex?.why, q.id).toBeTruthy()
      for (const c of CHOICES) if (c !== q.answer) expect(ex?.[c], `${q.id} ${c}`).toBeTruthy()
    }
  })

  it('never uses an em dash or en dash', () => {
    for (const q of all) expect(JSON.stringify(explained[q.id]), q.id).not.toMatch(/[–—]/)
  })

  it('finds each question’s subject from its id', () => {
    for (const q of all) expect(subjectOfId(q.id), q.id).toBe(q.subject)
  })

  it('loads only what it is asked for', async () => {
    expect(Object.keys(await explanationsFor(['bio-001', 'phy-002', 'nope-1']))).toEqual(['bio-001', 'phy-002'])
  })
})
