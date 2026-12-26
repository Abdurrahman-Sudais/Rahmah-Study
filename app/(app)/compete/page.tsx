import type { Metadata } from 'next'
import { getQuestionCounts, requireUser } from '@/lib/data'
import { SUBJECTS } from '@/lib/types'
import { loadBoard, loadChampions, loadPlayers, myChallenges } from '@/lib/compete-data'
import { champions, type Period } from '@/lib/compete'
import { CompeteView } from '@/components/views/CompeteView'

export const metadata: Metadata = { title: 'Compete' }
export const dynamic = 'force-dynamic'

export default async function CompetePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams
  const period: Period = p === 'all' ? 'all' : 'week'
  const { uid } = await requireUser()
  const [board, players, challenges, counts] = await Promise.all([loadBoard(period), loadPlayers(), myChallenges(uid), getQuestionCounts()])
  const subjects = SUBJECTS.filter((s) => counts[s] >= 5)
  // The blue tick always goes to this week's leader, whichever tab is open.
  const top = period === 'week' ? champions(board) : await loadChampions()
  return <CompeteView period={period} uid={uid} board={board} players={players} challenges={challenges} subjects={subjects} champions={top} />
}
