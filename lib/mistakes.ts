import { isLive } from './retired'

/** One answer, with when its test was taken (ISO time), so the latest try at each question wins. */
export type AnswerRow = { question_id: string; is_correct: boolean; attempt_id: string }

/**
 * The questions a student still gets wrong: the last time each one came up, it was wrong or left blank.
 * Getting it right later takes it off the list. Most recent mistakes first.
 */
export function mistakeIds(rows: readonly AnswerRow[], attemptTime: ReadonlyMap<string, string>): string[] {
  const last = new Map<string, { at: string; right: boolean }>()
  for (const r of rows) {
    const at = attemptTime.get(r.attempt_id)
    if (!at) continue
    const prev = last.get(r.question_id)
    if (!prev || at > prev.at) last.set(r.question_id, { at, right: r.is_correct })
  }
  return [...last.entries()]
    .filter(([id, v]) => !v.right && isLive(id))
    .sort((a, b) => (a[1].at < b[1].at ? 1 : a[1].at > b[1].at ? -1 : a[0].localeCompare(b[0])))
    .map(([id]) => id)
}

/** How many of her mistakes go into one retry test. */
export const MISTAKE_TEST_SIZE = 20
