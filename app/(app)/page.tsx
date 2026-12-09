import { HomeView } from '@/components/views/HomeView'
import { bestBySubject, getAttempts, getProfile, getQuestionCounts, practiceDays, requireUser } from '@/lib/data'
import { dateKey, lastSevenDays, STUDY_TZ, visibleStreak } from '@/lib/streak'

export default async function HomePage() {
  const { supabase } = await requireUser()
  const [profile, attempts, counts] = await Promise.all([getProfile(), getAttempts(supabase), getQuestionCounts()])
  const now = new Date()
  const today = dateKey(now)
  return (
    <HomeView
      name={profile.display_name}
      today={today}
      dateLine={new Intl.DateTimeFormat('en-GB', { timeZone: STUDY_TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(now)}
      serverHour={Number(new Intl.DateTimeFormat('en-GB', { timeZone: STUDY_TZ, hour: 'numeric', hourCycle: 'h23' }).format(now))}
      jambDate={profile.jamb_date}
      streak={visibleStreak({ current: profile.streak_current, best: profile.streak_best, lastDay: profile.last_practice_date }, today)}
      week={lastSevenDays(practiceDays(attempts), today)}
      best={bestBySubject(attempts)}
      counts={counts}
    />
  )
}
