import type { Metadata } from 'next'
import { requireUser } from '@/lib/data'
import { loadBoard, loadPlayers, myChallenges } from '@/lib/compete-data'
import type { Period } from '@/lib/compete'
import { CompeteView } from '@/components/views/CompeteView'

export const metadata: Metadata = { title: 'Compete' }
export const dynamic = 'force-dynamic'

export default async function CompetePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams
  const period: Period = p === 'all' ? 'all' : 'week'
  const { uid } = await requireUser()
  const [board, players, challenges] = await Promise.all([loadBoard(period), loadPlayers(), myChallenges(uid)])
  return <CompeteView period={period} uid={uid} board={board} players={players} challenges={challenges} />
}
