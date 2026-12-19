import type { Metadata } from 'next'
import { SettingsView } from '@/components/views/SettingsView'
import { getAttempts, getProfile, requireUser } from '@/lib/data'
import { getReminder } from '@/lib/push'
import { daysUntil } from '@/lib/messages'
import { dateKey, visibleStreak } from '@/lib/streak'

export const metadata: Metadata = { title: 'Profile' }

export default async function SettingsPage() {
  const { supabase, uid, email } = await requireUser()
  const [profile, reminder, attempts] = await Promise.all([getProfile(), getReminder(uid), getAttempts(supabase).catch(() => [])])
  const today = dateKey(new Date())
  const totals = attempts.reduce((acc, a) => ({ c: acc.c + a.correct, t: acc.t + a.total }), { c: 0, t: 0 })
  const stats = {
    tests: attempts.length,
    average: totals.t ? Math.round((totals.c / totals.t) * 100) : null,
    streak: visibleStreak({ current: profile.streak_current, best: profile.streak_best, lastDay: profile.last_practice_date }, today).current,
    daysToJamb: profile.jamb_date ? daysUntil(profile.jamb_date, today) : null,
  }
  return <SettingsView email={email} profile={profile} reminder={reminder} stats={stats} />
}
