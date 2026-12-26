import { STUDY_TZ, dateKey } from '@/lib/streak'
import { SUBJECT_GROUPS, SUBJECT_LABEL, SUBJECTS, isSubject, type Subject } from '@/lib/types'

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

/** Question ids start with their subject: "phy-702" is physics. */
const ID_PREFIX: Record<string, Subject> = {
  bio: 'biology', phy: 'physics', chem: 'chemistry', eng: 'english', cs: 'computer_studies', math: 'mathematics', acc: 'accounting',
  crs: 'crs', eco: 'economics', gov: 'government', com: 'commerce', lit: 'literature', geo: 'geography', civ: 'civic_education',
}
export function subjectOfId(id: string): Subject | null {
  return ID_PREFIX[id.split('-')[0]] ?? null
}

/** The subjects a challenge's questions come from, in the app's order. */
export function challengeSubjects(c: { subject: string; question_ids: readonly string[] }): Subject[] {
  if (c.subject !== 'mix') return isSubject(c.subject) ? [c.subject] : []
  const found = new Set(c.question_ids.map(subjectOfId))
  return SUBJECTS.filter((s) => found.has(s))
}

/** "Physics", or for a mixed challenge the subjects in it: "Mix: Physics, Chemistry & English". */
export function challengeLabel(c: { subject: string; question_ids: readonly string[] }): string {
  const xs = challengeSubjects(c).map((s) => SUBJECT_LABEL[s])
  if (c.subject !== 'mix') return xs[0] ?? 'Quiz'
  if (!xs.length) return 'Mix'
  return `Mix: ${xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} & ${xs[xs.length - 1]}`}`
}

/**
 * What a mixed challenge draws from: the subjects both players take; if they share none, the opponent's
 * (so they can take it on); if the opponent hasn't picked, the challenger's; otherwise everything available.
 */
export function mixPool(mine: readonly Subject[] | null, theirs: readonly Subject[] | null, available: readonly Subject[]): Subject[] {
  const ok = (xs: readonly Subject[] | null) => (xs ? available.filter((s) => xs.includes(s)) : [])
  const both = mine && theirs ? ok(theirs).filter((s) => mine.includes(s)) : []
  if (both.length) return both
  if (ok(theirs).length) return ok(theirs)
  if (ok(mine).length) return ok(mine)
  return [...available]
}

/** The subjects someone can be challenged in: the ones they take, or all of them if they haven't said. */
export function challengeChoices(theirs: readonly Subject[] | null, available: readonly Subject[]): Subject[] {
  const xs = theirs ? available.filter((s) => theirs.includes(s)) : []
  return xs.length ? xs : [...available]
}

/** "Science", "Arts", "Commercial" or "Social science": the group their subjects match best, if any clearly does. */
export function streamOf(subjects: readonly Subject[] | null): string | null {
  if (!subjects?.length) return null
  let best: { name: string; hits: number } | null = null
  for (const g of SUBJECT_GROUPS) {
    const hits = g.subjects.filter((s) => s !== 'english' && subjects.includes(s)).length
    if (!best || hits > best.hits) best = { name: g.name, hits }
  }
  return best && best.hits >= 2 ? best.name : null
}

/** Wins as a share of finished challenges, as a whole percent; null before the first one. */
export function winRate(r: { wins: number; losses: number; draws: number }): number | null {
  const n = r.wins + r.losses + r.draws
  return n ? Math.round((r.wins / n) * 100) : null
}

/** Who wears the badge: everyone sharing first place this week, as long as they have some XP. */
export function champions(week: readonly { id: string; rank: number; xp: number }[]): Set<string> {
  return new Set(week.filter((r) => r.rank === 1 && r.xp > 0).map((r) => r.id))
}
