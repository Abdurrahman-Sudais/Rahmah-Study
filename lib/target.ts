import { isMockAttempt, utmeScore } from './mock'
import type { Subject } from './types'

type Attempt = { total: number; time_limit_s?: number | null; by_subject?: Partial<Record<Subject, { total: number; correct: number }>> | null; created_at: string }

export interface TargetProgress {
  target: number
  /** Best and latest full-mock scores out of 400, or null before the first mock. */
  best: number | null
  latest: number | null
  /** Points still needed to reach the target from the best mock (0 once reached). */
  toGo: number | null
  /** The weakest subject in the latest mock: where the most marks are waiting. */
  focus: { subject: Subject; score: number } | null
}

/** How her full JAMB mocks compare with the score she's aiming for. `attempts` may be in any order. */
export function targetProgress(target: number, attempts: readonly Attempt[]): TargetProgress {
  const mocks = attempts.filter((a) => isMockAttempt(a)).sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  if (!mocks.length) return { target, best: null, latest: null, toGo: null, focus: null }
  const scores = mocks.map((m) => utmeScore(m.by_subject))
  const best = Math.max(...scores.map((s) => s.total))
  const parts = scores[0].parts
  const weakest = parts.reduce<(typeof parts)[number] | null>((w, p) => (!w || p.score < w.score ? p : w), null)
  return { target, best, latest: scores[0].total, toGo: Math.max(0, target - best), focus: weakest && { subject: weakest.subject, score: weakest.score } }
}

/** A target from the form: a whole number from 100 to 400, or null to clear it. Undefined means invalid. */
export function parseTarget(raw: string): number | null | undefined {
  const t = raw.trim()
  if (t === '') return null
  const n = Number(t)
  return Number.isInteger(n) && n >= 100 && n <= 400 ? n : undefined
}
