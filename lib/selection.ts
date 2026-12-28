import { MIX_SUBJECTS, orderSubjects, SUBJECTS, type Subject } from './types'

export type Rng = () => number

/** Small, fast seeded PRNG so selection is reproducible in tests. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher–Yates; returns a new array and never mutates the input. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Split `total` as evenly as possible; any remainder goes to the first subjects in order. */
export function splitEvenly(total: number, subjects: readonly Subject[] = MIX_SUBJECTS): Partial<Record<Subject, number>> {
  const out = Object.fromEntries(subjects.map((s) => [s, 0])) as Record<Subject, number>
  const base = Math.floor(total / subjects.length)
  const extra = total % subjects.length
  subjects.forEach((s, i) => (out[s] = base + (i < extra ? 1 : 0)))
  return out
}

export interface SelectOptions {
  /** One or more subjects; the count is split equally across them. */
  subjects: readonly Subject[]
  count: number
  /** On: questions come in a random order (mixed across subjects). Off: grouped by subject, bank order. */
  shuffle: boolean
  /** Exact number per subject (the JAMB mock); overrides the even split. */
  perSubject?: Partial<Record<Subject, number>>
  /** JAMB style: one block per subject, English first, shuffled inside each block. */
  sections?: boolean
  rng?: Rng
}

export interface BankItem {
  id: string
  subject: Subject
}

/**
 * Pick question ids for a test. Which questions are picked is always random (so each test is fresh);
 * `shuffle` controls the order she sees them in. If a subject has fewer questions than its share,
 * the shortfall is filled from the other subjects so she still gets `count` questions where possible.
 */
export function selectQuestions(bank: readonly BankItem[], opts: SelectOptions): string[] {
  const rng = opts.rng ?? Math.random
  const bySubject = new Map<Subject, BankItem[]>()
  for (const s of SUBJECTS) bySubject.set(s, [])
  bank.forEach((q) => bySubject.get(q.subject)?.push(q))
  const bankIndex = new Map(bank.map((q, i) => [q.id, i]))

  const subjects = orderSubjects(opts.subjects)
  if (subjects.length === 0) return []
  const want = opts.perSubject ?? splitEvenly(opts.count, subjects)

  const pools = new Map(subjects.map((s) => [s, shuffle(bySubject.get(s) ?? [], rng)]))
  const picked = new Map<Subject, BankItem[]>(subjects.map((s) => [s, []]))
  let shortfall = 0
  for (const s of subjects) {
    const pool = pools.get(s)!
    const take = Math.min(want[s] ?? 0, pool.length)
    picked.get(s)!.push(...pool.splice(0, take))
    shortfall += (want[s] ?? 0) - take
  }
  // Top up from whichever subjects still have questions left, round-robin.
  while (shortfall > 0) {
    let progressed = false
    for (const s of subjects) {
      if (shortfall === 0) break
      const next = pools.get(s)!.shift()
      if (next) {
        picked.get(s)!.push(next)
        shortfall--
        progressed = true
      }
    }
    if (!progressed) break
  }

  if (opts.sections) {
    const order = [...subjects.filter((s) => s === 'english'), ...subjects.filter((s) => s !== 'english')]
    return order.flatMap((s) => (opts.shuffle ? shuffle(picked.get(s)!, rng) : picked.get(s)!)).map((q) => q.id)
  }
  if (opts.shuffle) return shuffle(subjects.flatMap((s) => picked.get(s)!), rng).map((q) => q.id)
  return subjects.flatMap((s) => picked.get(s)!.sort((a, b) => bankIndex.get(a.id)! - bankIndex.get(b.id)!)).map((q) => q.id)
}
