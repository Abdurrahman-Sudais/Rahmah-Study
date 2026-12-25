import type { Metadata } from 'next'
import { getQuestionCounts, requireUser } from '@/lib/data'
import { SUBJECTS } from '@/lib/types'
import { loadBoard, loadPlayers, myChallenges } from '@/lib/compete-data'
import type { Period } from '@/lib/compete'
import { CompeteView } from '@/components/views/CompeteView'

export const metadata: Metadata = { title: 'Compete' }
export const dynamic = 'force-dynamic'

export default async function CompetePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams
  const period: Period = p === 'all' ? 'all' : 'week'
  const { uid } = await requireUser()
  const [board, players, challenges, counts] = await Promise.all([loadBoard(period), loadPlayers(), myChallenges(uid), getQuestionCounts()])
  const subjects = SUBJECTS.filter((s) => counts[s] >= 5)
  return <CompeteView period={period} uid={uid} board={board} players={players} challenges={challenges} subjects={subjects} />
}
