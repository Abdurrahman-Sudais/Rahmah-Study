/** All streak maths uses calendar days in Nigeria (WAT, UTC+1), keyed as 'YYYY-MM-DD'. */
export const STUDY_TZ = 'Africa/Lagos'

export function dateKey(d: Date, timeZone = STUDY_TZ): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = Date.parse(fromKey + 'T00:00:00Z')
  const b = Date.parse(toKey + 'T00:00:00Z')
  return Math.round((b - a) / 86_400_000)
}

export interface StreakState {
  current: number
  best: number
  lastDay: string | null
}

/**
 * The streak to show today. It stays alive through today if she practised yesterday
 * (she still has time); it drops to 0 once a whole day has been missed.
 */
export function visibleStreak(s: StreakState, today: string): { current: number; practisedToday: boolean } {
  if (!s.lastDay) return { current: 0, practisedToday: false }
  const gap = daysBetween(s.lastDay, today)
  if (gap === 0) return { current: s.current, practisedToday: true }
  if (gap === 1) return { current: s.current, practisedToday: false }
  return { current: 0, practisedToday: false }
}

/** Streak computed purely from the set of practice days (used to rebuild/verify from history). */
export function streakFromDays(days: Iterable<string>, today: string): { current: number; best: number } {
  const set = new Set(days)
  let best = 0
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue // not the start of a run
    let len = 1
    while (set.has(addDays(d, len))) len++
    best = Math.max(best, len)
  }
  let start = set.has(today) ? today : set.has(addDays(today, -1)) ? addDays(today, -1) : null
  let current = 0
  while (start && set.has(start)) {
    current++
    start = addDays(start, -1)
  }
  return { current, best }
}

export interface CalendarDay {
  key: string
  day: number
  inMonth: boolean
  practised: boolean
  isToday: boolean
  isFuture: boolean
}

/** Monday-first weeks for the month containing `monthKey` ('YYYY-MM-..'). */
export function monthCalendar(monthKey: string, practised: Iterable<string>, today: string): CalendarDay[][] {
  const set = new Set(practised)
  const first = monthKey.slice(0, 7) + '-01'
  const [y, m] = first.split('-').map(Number)
  const weekday = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7 // Mon=0
  let cursor = addDays(first, -weekday)
  const weeks: CalendarDay[][] = []
  do {
    const week: CalendarDay[] = []
    for (let i = 0; i < 7; i++) {
      week.push({
        key: cursor,
        day: Number(cursor.slice(8)),
        inMonth: cursor.slice(0, 7) === first.slice(0, 7),
        practised: set.has(cursor),
        isToday: cursor === today,
        isFuture: cursor > today,
      })
      cursor = addDays(cursor, 1)
    }
    weeks.push(week)
  } while (cursor.slice(0, 7) === first.slice(0, 7))
  return weeks
}

/** Last 7 days ending today, oldest first: for the Home "this week" dots. */
export function lastSevenDays(practised: Iterable<string>, today: string) {
  const set = new Set(practised)
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6)
    const [y, m, d] = key.split('-').map(Number)
    const label = 'SMTWTFS'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
    return { key, label, practised: set.has(key), isToday: key === today }
  })
}
