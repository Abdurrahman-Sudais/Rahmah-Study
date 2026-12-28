// Pure numbers for the admin dashboard: time spent, scores, activity per day. No I/O, so it's unit-tested.
// The dashboard keeps its own list of every subject in the shared database, so it reads the same in
// both apps (Rahmah's app has no Mathematics; Abdurraheem's does) and never breaks on a subject one app lacks.
import { addDays, dateKey, streakFromDays } from '@/lib/streak'
import { percent } from '@/lib/scoring'

/** Every subject the shared database allows (see supabase/migrations), in display order. */
export const ADMIN_SUBJECTS = [
  'mathematics', 'english', 'biology', 'physics', 'chemistry', 'computer_studies',
  'economics', 'government', 'literature', 'commerce', 'accounting', 'geography', 'crs', 'irs', 'civic_education',
] as const

const LABEL: Record<string, string> = {
  mathematics: 'Mathematics',
  english: 'English',
  biology: 'Biology',
  physics: 'Physics',
  chemistry: 'Chemistry',
  computer_studies: 'Computer Studies',
  economics: 'Economics',
  government: 'Government',
  literature: 'Literature in English',
  commerce: 'Commerce',
  accounting: 'Accounting',
  geography: 'Geography',
  crs: 'CRS',
  irs: 'IRS',
  civic_education: 'Civic Education',
}
const UTME_FOUR = ['english', 'biology', 'physics', 'chemistry']

/** "Physics", or "Computer Studies"; an unknown future subject shows as its own name, never crashes. */
export function subjectLabel(s: string): string {
  return LABEL[s] ?? s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

/** The subjects a saved test covered. Older mixed tests without a breakdown were the UTME four. */
export function testSubjects(a: { subject: string; by_subject?: Record<string, unknown> | null }): string[] {
  if (a.subject !== 'mix') return [a.subject]
  const keys = Object.keys(a.by_subject ?? {})
  const ordered = [...ADMIN_SUBJECTS.filter((s) => keys.includes(s)), ...keys.filter((k) => !(ADMIN_SUBJECTS as readonly string[]).includes(k))]
  return ordered.length ? ordered : UTME_FOUR
}

/** "Physics", "Physics & Chemistry", "UTME mix" (the four UTME subjects), "5 subjects"… */
export function testLabel(a: { subject: string; by_subject?: Record<string, unknown> | null }): string {
  const s = testSubjects(a)
  if (s.length === 1) return subjectLabel(s[0])
  if (s.length === 4 && UTME_FOUR.every((u) => s.includes(u))) return 'UTME mix'
  const names = s.map(subjectLabel)
  return names.length <= 3 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : `${names.length} subjects`
}

export interface AdminAttempt {
  id: string
  user_id: string
  subject: string // one subject, or 'mix'
  total: number
  correct: number
  duration_s: number
  time_limit_s: number | null
  by_subject: Record<string, { total: number; correct: number } | undefined>
  started_at: string
  created_at: string
}

export interface DayMinutes {
  day: string // YYYY-MM-DD, Nigeria time
  minutes: number
  tests: number
}

export interface StudentStats {
  tests: number
  totalSeconds: number
  weekSeconds: number // last 7 days including today
  weekTests: number
  averagePercent: number | null // all questions ever answered, weighted by question count
  bestPercent: number | null
  lastPercent: number | null
  lastActive: string | null // ISO time of the latest submitted test
  daysActive: number
  streak: { current: number; best: number }
  subjects: { subject: string; percent: number; answered: number }[]
  weakest: string | null
  daily: DayMinutes[] // oldest → newest, `days` long
  trend: { id: string; at: string; percent: number; label: string }[] // oldest → newest, last 20 tests
}

/** The day a test counts for: when it was started, in Nigeria time. */
export function attemptDay(a: Pick<AdminAttempt, 'started_at' | 'created_at'>): string {
  return dateKey(new Date(a.started_at ?? a.created_at))
}

/** Minutes and test count per day for the `days` days ending today (zeros included). */
export function minutesByDay(attempts: readonly AdminAttempt[], today: string, days: number): DayMinutes[] {
  const out: DayMinutes[] = []
  const index = new Map<string, DayMinutes>()
  for (let i = days - 1; i >= 0; i--) {
    const d: DayMinutes = { day: addDays(today, -i), minutes: 0, tests: 0 }
    out.push(d)
    index.set(d.day, d)
  }
  const seconds = new Map<string, number>()
  for (const a of attempts) {
    const key = attemptDay(a)
    const d = index.get(key)
    if (!d) continue
    d.tests++
    seconds.set(key, (seconds.get(key) ?? 0) + Math.max(0, a.duration_s))
  }
  for (const d of out) d.minutes = Math.round((seconds.get(d.day) ?? 0) / 60)
  return out
}

export function studentStats(attempts: readonly AdminAttempt[], today: string, days = 14): StudentStats {
  const sorted = [...attempts].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  const weekStart = addDays(today, -6)
  const week = sorted.filter((a) => attemptDay(a) >= weekStart && attemptDay(a) <= today)
  const total = sorted.reduce((n, a) => n + a.total, 0)
  const correct = sorted.reduce((n, a) => n + a.correct, 0)
  const percents = sorted.map((a) => percent(a.correct, a.total))
  const dayKeys = new Set(sorted.map(attemptDay))
  const subjects = subjectAverages(sorted)
  const last = sorted.at(-1)
  return {
    tests: sorted.length,
    totalSeconds: sorted.reduce((n, a) => n + Math.max(0, a.duration_s), 0),
    weekSeconds: week.reduce((n, a) => n + Math.max(0, a.duration_s), 0),
    weekTests: week.length,
    averagePercent: total ? percent(correct, total) : null,
    bestPercent: percents.length ? Math.max(...percents) : null,
    lastPercent: last ? percent(last.correct, last.total) : null,
    lastActive: last ? last.created_at : null,
    daysActive: dayKeys.size,
    streak: streakFromDays(dayKeys, today),
    subjects,
    weakest: weakestSubject(subjects),
    daily: minutesByDay(sorted, today, days),
    trend: sorted.slice(-20).map((a) => ({ id: a.id, at: a.created_at, percent: percent(a.correct, a.total), label: testLabel(a) })),
  }
}

/** Average % per subject over every test (a mixed test counts per subject), in display order. */
export function subjectAverages(attempts: readonly AdminAttempt[]) {
  const acc = new Map<string, { total: number; correct: number }>()
  for (const a of attempts) {
    // A single-subject test saved without a breakdown still counts for its subject.
    const parts = Object.keys(a.by_subject ?? {}).length ? a.by_subject : { [a.subject]: { total: a.total, correct: a.correct } }
    for (const [subject, r] of Object.entries(parts)) {
      if (!r || subject === 'mix' || r.total <= 0) continue
      const x = acc.get(subject) ?? { total: 0, correct: 0 }
      x.total += r.total
      x.correct += r.correct
      acc.set(subject, x)
    }
  }
  const order = [...ADMIN_SUBJECTS, ...[...acc.keys()].filter((k) => !(ADMIN_SUBJECTS as readonly string[]).includes(k))]
  return order.filter((s) => acc.has(s)).map((s) => ({ subject: s, percent: percent(acc.get(s)!.correct, acc.get(s)!.total), answered: acc.get(s)!.total }))
}

/** Lowest average among subjects with at least `minQuestions` answered; null when none qualify. */
export function weakestSubject(avgs: ReturnType<typeof subjectAverages>, minQuestions = 10): string | null {
  const eligible = avgs.filter((a) => a.answered >= minQuestions)
  if (!eligible.length) return null
  return eligible.reduce((lo, a) => (a.percent < lo.percent ? a : lo)).subject
}

/** "2h 05m", "45m", "0m": total study time for dashboards (seconds dropped). */
export function formatStudyTime(totalSeconds: number): string {
  const m = Math.floor(Math.max(0, totalSeconds) / 60)
  const h = Math.floor(m / 60)
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`
}

/** "Today", "Yesterday", "3 days ago", or a date, relative to `today` (Nigeria time). */
export function relativeDay(iso: string | null, today: string): string {
  if (!iso) return 'Never'
  const key = dateKey(new Date(iso))
  const gap = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(key + 'T00:00:00Z')) / 86_400_000)
  if (gap <= 0) return 'Today'
  if (gap === 1) return 'Yesterday'
  if (gap < 7) return `${gap} days ago`
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(key + 'T00:00:00Z'))
}
