import { describe, expect, it } from 'vitest'
import { mulberry32, selectQuestions, shuffle, splitEvenly, type BankItem } from '@/lib/selection'
import { attemptLabel, attemptSubjects, MIX_SUBJECTS, SUBJECTS, subjectsLabel, type Subject } from '@/lib/types'
import questions from '../questions.json'

// A subject with no questions yet (e.g. a new one still being written) is just empty here.
const bank: BankItem[] = SUBJECTS.flatMap((s) => ((questions as unknown as Partial<Record<Subject, { id: string }[]>>)[s] ?? []).map((q) => ({ id: q.id, subject: s })))
const subjectOf = new Map(bank.map((b) => [b.id, b.subject]))
const countBy = (ids: string[]) => ids.reduce<Record<string, number>>((a, id) => ((a[subjectOf.get(id)!] = (a[subjectOf.get(id)!] ?? 0) + 1), a), {})

describe('splitEvenly', () => {
  it.each([
    [20, [5, 5, 5, 5]],
    [40, [10, 10, 10, 10]],
    [100, [25, 25, 25, 25]],
    [10, [3, 3, 2, 2]],
  ])('splits %i across the four subjects', (n, expected) => {
    const s = splitEvenly(n)
    expect(MIX_SUBJECTS.map((x) => s[x])).toEqual(expected)
    expect(Object.values(s).reduce((a, b) => a + (b ?? 0), 0)).toBe(n)
  })
})

describe('shuffle', () => {
  it('keeps every item exactly once and does not mutate the input', () => {
    const input = Array.from({ length: 50 }, (_, i) => i)
    const copy = input.slice()
    const out = shuffle(input, mulberry32(1))
    expect(input).toEqual(copy)
    expect(out.slice().sort((a, b) => a - b)).toEqual(input)
    expect(out).not.toEqual(input)
  })
  it('is reproducible with the same seed', () => {
    expect(shuffle([1, 2, 3, 4, 5, 6], mulberry32(7))).toEqual(shuffle([1, 2, 3, 4, 5, 6], mulberry32(7)))
  })
  it('puts each item in each position roughly equally often (unbiased)', () => {
    const rng = mulberry32(42)
    const firsts = [0, 0, 0, 0]
    for (let i = 0; i < 8000; i++) firsts[shuffle([0, 1, 2, 3], rng)[0]]++
    for (const f of firsts) expect(f).toBeGreaterThan(1800)
  })
})

describe('selectQuestions', () => {
  it.each([20, 40, 100])('UTME mix of %i splits equally across subjects', (count) => {
    const ids = selectQuestions(bank, { subjects: MIX_SUBJECTS, count, shuffle: true, rng: mulberry32(3) })
    expect(ids).toHaveLength(count)
    expect(new Set(ids).size).toBe(count)
    expect(countBy(ids)).toEqual(Object.fromEntries(MIX_SUBJECTS.map((s) => [s, count / 4])))
  })

  it('UTME mix never includes Computer Studies, even though the bank has it', () => {
    expect(bank.some((b) => b.subject === 'computer_studies')).toBe(true)
    const ids = selectQuestions(bank, { subjects: MIX_SUBJECTS, count: 100, shuffle: true, rng: mulberry32(8) })
    expect(countBy(ids).computer_studies).toBeUndefined()
  })

  it('Computer Studies can be practised on its own', () => {
    const ids = selectQuestions(bank, { subjects: ['computer_studies'], count: 40, shuffle: true, rng: mulberry32(6) })
    expect(countBy(ids)).toEqual({ computer_studies: 40 })
  })

  it('single subject only returns that subject', () => {
    const ids = selectQuestions(bank, { subjects: ['chemistry'], count: 40, shuffle: true, rng: mulberry32(5) })
    expect(ids).toHaveLength(40)
    expect(countBy(ids)).toEqual({ chemistry: 40 })
  })

  it('shuffle off: grouped by subject in the UTME order, bank order within a subject', () => {
    const ids = selectQuestions(bank, { subjects: MIX_SUBJECTS, count: 20, shuffle: false, rng: mulberry32(9) })
    const subjects = ids.map((id) => subjectOf.get(id))
    expect(subjects).toEqual([...Array(5).fill('biology'), ...Array(5).fill('physics'), ...Array(5).fill('chemistry'), ...Array(5).fill('english')])
    const bio = ids.slice(0, 5)
    expect(bio).toEqual(bio.slice().sort((a, b) => bank.findIndex((x) => x.id === a) - bank.findIndex((x) => x.id === b)))
  })

  it('shuffle on: subjects are interleaved', () => {
    const ids = selectQuestions(bank, { subjects: MIX_SUBJECTS, count: 40, shuffle: true, rng: mulberry32(11) })
    const firstTen = new Set(ids.slice(0, 10).map((id) => subjectOf.get(id)))
    expect(firstTen.size).toBeGreaterThan(1)
  })

  it('different tests get different questions', () => {
    const a = selectQuestions(bank, { subjects: ['biology'], count: 20, shuffle: false, rng: mulberry32(1) })
    const b = selectQuestions(bank, { subjects: ['biology'], count: 20, shuffle: false, rng: mulberry32(2) })
    expect(a).not.toEqual(b)
  })

  it('tops up from other subjects when one runs short', () => {
    const small: BankItem[] = [
      ...bank.filter((b) => b.subject === 'biology').slice(0, 3),
      ...bank.filter((b) => b.subject !== 'biology'),
    ]
    const ids = selectQuestions(small, { subjects: MIX_SUBJECTS, count: 40, shuffle: true, rng: mulberry32(4) })
    expect(ids).toHaveLength(40)
    expect(new Set(ids).size).toBe(40)
    expect(countBy(ids).biology).toBe(3)
  })

  it('never returns more than the bank holds', () => {
    const ids = selectQuestions(bank.filter((b) => b.subject === 'biology').slice(0, 7), { subjects: ['biology'], count: 20, shuffle: true, rng: mulberry32(1) })
    expect(ids).toHaveLength(7)
  })

  it('any set of subjects: questions split equally, nothing from unticked subjects', () => {
    const ids = selectQuestions(bank, { subjects: ['physics', 'chemistry'], count: 40, shuffle: true, rng: mulberry32(12) })
    expect(countBy(ids)).toEqual({ physics: 20, chemistry: 20 })
  })

  it('an uneven split gives the extra question to the first subject', () => {
    const ids = selectQuestions(bank, { subjects: ['english', 'biology', 'computer_studies'], count: 20, shuffle: true, rng: mulberry32(13) })
    expect(countBy(ids)).toEqual({ biology: 7, english: 7, computer_studies: 6 })
  })

  it('no subjects means no questions', () => {
    expect(selectQuestions(bank, { subjects: [], count: 20, shuffle: true })).toEqual([])
  })
})

describe('subject set labels', () => {
  it.each([
    [['physics'], 'Physics'],
    [['chemistry', 'physics'], 'Physics & Chemistry'],
    [['english', 'biology', 'computer_studies'], 'Biology, English & Computer Studies'],
    [[...MIX_SUBJECTS], 'UTME mix'],
    [[...SUBJECTS], 'All subjects'],
  ] as [Subject[], string][])('%j is called %s', (set, label) => {
    expect(subjectsLabel(set)).toBe(label)
  })

  it('a saved mixed test is named from its per-subject breakdown', () => {
    const a = { subject: 'mix' as const, by_subject: { chemistry: { total: 10, correct: 5 }, physics: { total: 10, correct: 6 } } }
    expect(attemptSubjects(a)).toEqual(['physics', 'chemistry'])
    expect(attemptLabel(a)).toBe('Physics & Chemistry')
  })

  it('an old mixed test without a breakdown counts as the UTME four', () => {
    expect(attemptSubjects({ subject: 'mix', by_subject: {} })).toEqual([...MIX_SUBJECTS])
  })
})
