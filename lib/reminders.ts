import { daysUntil } from '@/lib/messages'
import { daysBetween } from '@/lib/streak'

/** What a student (or the admin) can set. `time` is Nigeria time, to the nearest 5 minutes. */
export interface ReminderSettings {
  enabled: boolean
  time: string
}
export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, time: '19:00' }

/** 05:00 to 22:55, every 5 minutes. */
export const REMINDER_TIMES: readonly string[] = Array.from({ length: 18 * 12 }, (_, i) => {
  const m = 5 * 60 + i * 5
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
})
export const isReminderTime = (x: unknown): x is string => typeof x === 'string' && REMINDER_TIMES.includes(x)
/** The same time if it's allowed, or the closest one in that half of the day: 3 am → 5 am, 11 pm → 10:55 pm. */
export function nearestReminderTime(time: string): string {
  if (REMINDER_TIMES.includes(time)) return time
  return time < REMINDER_TIMES[0] ? REMINDER_TIMES[0] : REMINDER_TIMES[REMINDER_TIMES.length - 1]
}

/** '19:00' → '7:00 pm' */
export function formatReminderTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

/** A reminder may go out up to an hour late (if a check was missed), never later. */
const GRACE_MIN = 60
/** Away this many days or more: only a nudge every AWAY_EVERY days, and none after AWAY_STOP. */
const AWAY_EVERY = 3
const AWAY_STOP = 14

export interface ReminderFacts {
  enabled: boolean
  time: string
  /** Day the reminder was last turned on or changed. */
  since: string
  lastSentOn: string | null
  lastPracticeDay: string | null
  /** Now, in Nigeria. */
  today: string
  minuteOfDay: number
}

export function isReminderDue(f: ReminderFacts): boolean {
  if (!f.enabled || f.lastSentOn === f.today || f.lastPracticeDay === f.today) return false
  const [h, m] = f.time.split(':').map(Number)
  const late = f.minuteOfDay - (h * 60 + m)
  if (late < 0 || late >= GRACE_MIN) return false
  // Changing the settings counts as a fresh start, so someone away for weeks hears from us again.
  const from = f.lastPracticeDay && f.lastPracticeDay > f.since ? f.lastPracticeDay : f.since
  const away = daysBetween(from, f.today)
  if (away < AWAY_EVERY) return true
  return away <= AWAY_STOP && away % AWAY_EVERY === 0
}

export interface ReminderMessage {
  title: string
  body: string
  url: string
}

export interface MessageFacts {
  name: string
  today: string
  /** The streak still alive today (0 once a day was missed). */
  streak: number
  jambDate: string | null
  lastPracticeDay: string | null
  weakest: { id: string; label: string } | null
}

/** Picks today's message: the same inputs give the same text, and the wording changes from day to day. */
export function reminderMessage(f: MessageFacts): ReminderMessage {
  const day = daysBetween('2026-01-01', f.today)
  const pick = <T,>(xs: readonly T[]): T => xs[((day % xs.length) + xs.length) % xs.length]
  const practice = '/practice'
  const weakUrl = f.weakest ? `/practice?subject=${f.weakest.id}` : practice
  const exam = f.jambDate ? daysUntil(f.jambDate, f.today) : null
  const away = f.lastPracticeDay ? daysBetween(f.lastPracticeDay, f.today) : 0

  const options: ReminderMessage[] = []
  if (exam !== null && exam >= 1 && exam <= 30) {
    const left = exam === 1 ? 'JAMB is tomorrow' : `JAMB is in ${exam} days`
    options.push({
      title: `${left}, ${f.name}`,
      body: f.weakest ? `Try some ${f.weakest.label} today. It has your lowest average.` : 'One short test today keeps you sharp.',
      url: weakUrl,
    })
  }
  if (f.streak > 0) {
    options.push({
      title: f.streak === 1 ? `Make it two days in a row, ${f.name}` : `Your ${f.streak}-day streak ends today`,
      body: f.streak === 1 ? 'You practised yesterday. One short test starts a streak.' : pick(['One short test keeps it going.', `You’ve come this far, ${f.name}. One test saves it.`, 'Twenty questions and it’s safe.']),
      url: practice,
    })
  }
  if (options.length) return pick(options)

  if (away >= AWAY_EVERY) {
    return pick([
      { title: `Ready when you are, ${f.name}`, body: 'It’s been a few days. One short test is an easy way back in.', url: practice },
      { title: `Pick up where you left off, ${f.name}`, body: 'Twenty questions is all it takes to get going again.', url: practice },
    ])
  }
  return pick([
    { title: `Time to study, ${f.name}`, body: 'One short test today is a good start.', url: practice },
    f.weakest
      ? { title: `A little ${f.weakest.label} today?`, body: 'It has your lowest average, so it’s where you can gain the most.', url: weakUrl }
      : { title: `Twenty questions, ${f.name}?`, body: 'Pick any subject and see how you do.', url: practice },
    { title: 'Your practice room is open', body: `Ready for a few questions, ${f.name}?`, url: practice },
  ])
}

/** Real browser push services only: the server posts to this address, so it must never be an arbitrary one. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /^web\.push\.apple\.com$/]

export interface PushSub {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/** Checks a subscription sent by the browser; null if it isn't a real one. */
export function parsePushSub(x: unknown): PushSub | null {
  const s = x as Partial<PushSub> | null
  const key = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_=-]{10,200}$/.test(v)
  if (typeof s?.endpoint !== 'string' || s.endpoint.length > 1000 || !key(s.keys?.p256dh) || !key(s.keys?.auth)) return null
  try {
    const u = new URL(s.endpoint)
    if (u.protocol !== 'https:' || u.port || !PUSH_HOSTS.some((h) => h.test(u.hostname))) return null
  } catch {
    return null
  }
  return { endpoint: s.endpoint, keys: { p256dh: s.keys!.p256dh, auth: s.keys!.auth } }
}
