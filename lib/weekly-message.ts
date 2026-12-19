import { formatStudyTime } from '@/lib/admin-stats'
import type { ReminderMessage } from '@/lib/reminders'

/** Sunday from 6 pm, Nigeria time (UTC+1, no daylight saving). */
export function reportDue(now: Date): boolean {
  const lagos = new Date(now.getTime() + 3600_000)
  return lagos.getUTCDay() === 0 && lagos.getUTCHours() >= 18
}

export interface WeekLine {
  name: string
  tests: number
  seconds: number
  percent: number | null
}

/** One line per student, busiest first: "Abdullah: 3 tests, 45m, 62%" or "Rahmah: no tests this week". */
export function reportMessage(lines: readonly WeekLine[]): ReminderMessage {
  const sorted = [...lines].sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name))
  const active = sorted.filter((l) => l.tests > 0)
  const body = sorted
    .slice(0, 6)
    .map((l) => (l.tests ? `${l.name}: ${l.tests} ${l.tests === 1 ? 'test' : 'tests'}, ${formatStudyTime(l.seconds)}, ${l.percent}%` : `${l.name}: no tests this week`))
    .join('\n')
  return {
    title: `Weekly report: ${active.length} of ${sorted.length} studied`,
    body: (body || 'No students yet.') + (sorted.length > 6 ? `\n+${sorted.length - 6} more` : ''),
    url: '/admin',
  }
}

