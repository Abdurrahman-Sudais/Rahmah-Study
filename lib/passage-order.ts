/** The passage a question is about, sent with the question so the test screen can show it. */
export interface Passage {
  id: string
  /** The instruction line, e.g. "Read the passage and answer the questions that follow." */
  title: string
  /** Paragraphs separated by blank lines. Cloze gaps are written "(1) ____". */
  text: string
}

/**
 * Keeps questions on the same passage together, as in the real exam: each passage's questions move up to
 * where its first one was picked, in their own order (so cloze gaps run 1, 2, 3). Others keep their place.
 */
export function groupByPassage<T>(items: readonly T[], passageId: (item: T) => string | undefined, order: (a: T, b: T) => number): T[] {
  const groups = new Map<string, T[]>()
  for (const it of items) {
    const p = passageId(it)
    if (p) groups.set(p, [...(groups.get(p) ?? []), it])
  }
  const out: T[] = []
  const done = new Set<string>()
  for (const it of items) {
    const p = passageId(it)
    if (!p) out.push(it)
    else if (!done.has(p)) {
      done.add(p)
      out.push(...groups.get(p)!.sort(order))
    }
  }
  return out
}

/** "Gap 3" → 3, for highlighting the gap in a cloze passage. */
export function gapNumber(question: string): number | null {
  const m = /^Gap (\d+)$/.exec(question.trim())
  return m ? Number(m[1]) : null
}
