import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getQuestionCounts, requireUser } from '@/lib/data'
import { SUBJECTS } from '@/lib/types'
import { loadPlayerProfile } from '@/lib/compete-data'
import { Avatar } from '@/components/ui/Avatar'
import { ButtonLink } from '@/components/ui/Button'
import { NeedsInternet } from '@/components/Offline'
import { ChallengeButton } from '../../CompeteClient'

export const metadata: Metadata = { title: 'Player' }
export const dynamic = 'force-dynamic'

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 rounded-md bg-subtle px-2 py-3 text-center">
      <span className="text-h3 tabular-nums">{value}</span>
      <span className="text-small text-muted">{label}</span>
    </div>
  )
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { uid } = await requireUser()
  const [p, counts] = await Promise.all([loadPlayerProfile(id, uid), getQuestionCounts()])
  if (!p) notFound()
  const mine = id === uid
  const { record: r, versus: v } = p
  const played = v.wins + v.losses + v.draws

  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-5">
      <section className="flex flex-col items-center gap-3 rounded-md border border-border bg-surface px-5 pt-6 pb-5 text-center">
        <Avatar name={p.player.name} url={p.player.avatarUrl} size={96} />
        <h1 className="max-w-full text-h2 break-words [overflow-wrap:anywhere]">
          {p.player.name}
          {mine && <span className="text-muted"> (you)</span>}
        </h1>
        <p className="text-small text-muted">
          {p.week.rank ? `#${p.week.rank} this week` : 'Not ranked this week'} · {p.all.rank ? `#${p.all.rank} all time` : 'Not ranked yet'}
        </p>
        <div className="grid w-full grid-cols-3 gap-2">
          <Stat value={String(p.week.xp)} label="XP this week" />
          <Stat value={String(p.all.xp)} label="XP all time" />
          <Stat value={p.average === null ? '-' : `${p.average}%`} label="average" />
        </div>
      </section>

      <section aria-labelledby="record-title" className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5">
        <h2 id="record-title" className="text-h3">
          Challenges
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={String(r.wins)} label={r.wins === 1 ? 'win' : 'wins'} />
          <Stat value={String(r.losses)} label={r.losses === 1 ? 'loss' : 'losses'} />
          <Stat value={String(r.draws)} label={r.draws === 1 ? 'draw' : 'draws'} />
        </div>
        <p className="text-small text-muted">{p.tests} practice test{p.tests === 1 ? '' : 's'} taken</p>
        {!mine && (
          <p className="text-body break-words">
            {played === 0
              ? 'You haven’t played each other yet.'
              : `You vs ${p.player.name}: ${v.wins} win${v.wins === 1 ? '' : 's'}, ${v.losses} loss${v.losses === 1 ? '' : 'es'}${v.draws ? `, ${v.draws} draw${v.draws === 1 ? '' : 's'}` : ''}.`}
          </p>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        {!mine && (
          <NeedsInternet className="sm:flex-1 [&_button]:w-full">
            <ChallengeButton opponentId={id} opponentName={p.player.name} big subjects={SUBJECTS.filter((s) => counts[s] >= 5)} />
          </NeedsInternet>
        )}
        <ButtonLink href="/compete" variant="secondary" size="lg" className="sm:flex-1">
          Back to leaderboard
        </ButtonLink>
      </div>
    </div>
  )
}
