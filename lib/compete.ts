import { STUDY_TZ, dateKey } from '@/lib/streak'

/** A challenge: the same few questions for both players, against the clock. */
export const CHALLENGE = { questions: 5, seconds: 90, graceSeconds: 15, expireHours: 24 } as const

/** Time for the whole challenge, by subject: calculation subjects get longer. */
export const CHALLENGE_SECONDS: Record<string, number> = {
  mathematics: 180,
  physics: 150,
  chemistry: 135,
  computer_studies: 100,
  biology: 90,
  english: 90,
  mix: 120,
}
export function challengeSeconds(subject: string): number {
  return CHALLENGE_SECONDS[subject] ?? CHALLENGE.seconds
}
/** XP: one per correct answer in practice, plus a bonus for each challenge result. */
export const XP = { win: 15, draw: 5 } as const

export type Period = 'week' | 'all'
export type Side = 'challenger' | 'opponent'

/** Monday 00:00 Lagos time of the week `now` falls in, as an ISO timestamp. */
export function weekStartIso(now: Date): string {
  const today = dateKey(now, STUDY_TZ)
  const d = new Date(`${today}T00:00:00Z`)
  const back = (d.getUTCDay() + 6) % 7 // Monday = 0
  d.setUTCDate(d.getUTCDate() - back)
  return `${d.toISOString().slice(0, 10)}T00:00:00+01:00`
}

export interface PlayerResult {
  score: number
  timeS: number
}

/** Who won: more right answers wins; a tie goes to the faster player; the same score and time is a draw. */
export function outcome(c: PlayerResult, o: PlayerResult): Side | 'draw' {
  if (c.score !== o.score) return c.score > o.score ? 'challenger' : 'opponent'
  if (c.timeS !== o.timeS) return c.timeS < o.timeS ? 'challenger' : 'opponent'
  return 'draw'
}

/** Seconds taken, and whether the answers arrived too late to count. */
export function timing(startedAt: string | Date, now: Date, limit: number = CHALLENGE.seconds): { timeS: number; late: boolean } {
  const s = Math.max(0, Math.round((now.getTime() - new Date(startedAt).getTime()) / 1000))
  return { timeS: Math.min(s, limit), late: s > limit + CHALLENGE.graceSeconds }
}

/** Right answers out of the challenge's questions; anything not a real answer scores nothing. */
export function grade(ids: readonly string[], key: ReadonlyMap<string, string>, answers: unknown): { score: number; picked: Record<string, string> } {
  const given = answers && typeof answers === 'object' ? (answers as Record<string, unknown>) : {}
  const picked: Record<string, string> = {}
  let score = 0
  for (const id of ids) {
    const a = given[id]
    if (typeof a !== 'string' || !/^[A-D]$/.test(a)) continue
    picked[id] = a
    if (key.get(id) === a) score++
  }
  return { score, picked }
}

export function isExpired(createdAt: string, now: Date): boolean {
  return now.getTime() - new Date(createdAt).getTime() > CHALLENGE.expireHours * 3_600_000
}

export interface BoardRow {
  id: string
  name: string
  avatarUrl: string | null
  xp: number
  wins: number
}

/** Highest XP first; ties share a rank (1, 2, 2, 4). */
export function rankRows<T extends { xp: number; name: string }>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
  let rank = 0
  return sorted.map((r, i) => {
    if (i === 0 || sorted[i - 1].xp !== r.xp) rank = i + 1
    return { ...r, rank }
  })
}
