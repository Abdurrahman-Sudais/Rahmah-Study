import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminEmail } from '@/lib/env'
import { attemptDay, studentStats, type AdminAttempt } from '@/lib/admin-stats'
import { sendToUser } from '@/lib/push'
import { addDays, dateKey } from '@/lib/streak'
import { reportDue, reportMessage, type WeekLine } from '@/lib/weekly-message'

/** The last 7 days (today included) for every student, from the service-role client. */
export { reportMessage }

export async function weekLines(now = new Date()): Promise<{ lines: WeekLine[]; adminIds: string[] }> {
  const db = createAdminClient()
  const today = dateKey(now)
  const since = addDays(today, -6)
  const [usersRes, profilesRes, attemptsRes] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: 200 }),
    db.from('profile').select('user_id, display_name'),
    db.from('attempts').select('id, user_id, subject, total, correct, duration_s, time_limit_s, by_subject, started_at, created_at').gte('created_at', new Date(now.getTime() - 9 * 86400_000).toISOString()),
  ])
  if (usersRes.error) throw usersRes.error
  const names = new Map((profilesRes.data ?? []).map((p) => [p.user_id as string, p.display_name as string]))
  const attempts = ((attemptsRes.data ?? []) as AdminAttempt[]).filter((a) => attemptDay(a) >= since)
  const users = usersRes.data.users
  const lines = users
    .filter((u) => !isAdminEmail(u.email))
    .map((u) => {
      const mine = attempts.filter((a) => a.user_id === u.id)
      const st = studentStats(mine, today, 7)
      const t = mine.reduce((n, a) => n + a.total, 0)
      const c = mine.reduce((n, a) => n + a.correct, 0)
      return { name: names.get(u.id) ?? u.email?.split('@')[0] ?? 'Student', tests: mine.length, seconds: st.weekSeconds, percent: t ? Math.round((c / t) * 100) : null }
    })
  return { lines, adminIds: users.filter((u) => isAdminEmail(u.email)).map((u) => u.id) }
}

/** Called by the 5-minute schedule. Sends once per week, on Sunday evening, to every admin's phones. */
export async function runWeeklyReport(now = new Date()): Promise<{ sent: number } | null> {
  if (!reportDue(now)) return null
  const db = createAdminClient()
  const weekStart = addDays(dateKey(now), -6)
  // Claim this week first; if the row already exists, another run (or the other app) has sent it.
  const { data: claimed, error } = await db.from('weekly_reports').upsert({ week_start: weekStart }, { onConflict: 'week_start', ignoreDuplicates: true }).select('week_start')
  if (error || !claimed?.length) return null
  const { lines, adminIds } = await weekLines(now)
  const message = reportMessage(lines)
  let sent = 0
  for (const id of adminIds) sent += await sendToUser(id, message)
  await db.from('weekly_reports').update({ sent }).eq('week_start', weekStart)
  return { sent }
}
