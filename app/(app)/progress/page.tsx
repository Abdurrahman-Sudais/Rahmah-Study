import type { Metadata } from 'next'
import { ProgressView } from '@/components/views/ProgressView'
import { getAnswerRows, getAttempts, getProfile, requireUser } from '@/lib/data'
import { weakTopics } from '@/lib/topics'
import { mistakeIds } from '@/lib/mistakes'
import { dateKey } from '@/lib/streak'

export const metadata: Metadata = { title: 'Progress' }

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { supabase } = await requireUser()
  const [{ m }, profile, attempts, answers] = await Promise.all([searchParams, getProfile(), getAttempts(supabase), getAnswerRows(supabase).catch(() => [])])
  const today = dateKey(new Date())
  const month = m && /^\d{4}-\d{2}$/.test(m) && m <= today.slice(0, 7) ? m : today.slice(0, 7)
  return (
    <ProgressView
      name={profile.display_name}
      attempts={attempts}
      streakState={{ current: profile.streak_current, best: profile.streak_best, lastDay: profile.last_practice_date }}
      today={today}
      month={month}
      weakTopics={weakTopics(answers)}
      mistakes={mistakeIds(answers, new Map(attempts.map((a) => [a.id, a.created_at]))).length}
    />
  )
}
