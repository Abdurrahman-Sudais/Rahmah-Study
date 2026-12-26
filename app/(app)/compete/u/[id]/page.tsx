import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getQuestionCounts, requireUser } from '@/lib/data'
import { SUBJECT_LABEL, SUBJECTS } from '@/lib/types'
import { loadPlayerProfile, loadPlayers } from '@/lib/compete-data'
import { challengeLabel, streamOf } from '@/lib/compete'
import { Avatar } from '@/components/ui/Avatar'
import { ButtonLink } from '@/components/ui/Button'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { NeedsInternet } from '@/components/Offline'
import { cx } from '@/lib/cx'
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

const RESULT = {
  won: { text: 'Won', className: 'bg-mint text-primary' },
  lost: { text: 'Lost', className: 'bg-wrong-tint text-wrong' },
  draw: { text: 'Draw', className: 'bg-subtle text-muted' },
} as const

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { uid } = await requireUser()
  const [p, counts, players] = await Promise.all([loadPlayerProfile(id, uid), getQuestionCounts(), loadPlayers()])
  if (!p) notFound()
  const mine = id === uid
  const { record: r, versus: v } = p
  const played = v.wins + v.losses + v.draws
  const games = r.wins + r.losses + r.draws
  const stream = streamOf(p.player.subjects)
  const first = p.player.name.split(' ')[0]

  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-5">
      <section className="flex flex-col items-center gap-3 rounded-md border border-border bg-surface px-5 pt-6 pb-5 text-center">
        <Avatar name={p.player.name} url={p.player.avatarUrl} size={96} />
        <h1 className="max-w-full text-h2 break-words [overflow-wrap:anywhere]">
          {p.player.name}
          {p.champion && <VerifiedBadge size={22} />}
          {mine && <span className="text-muted"> (you)</span>}
        </h1>
        <p className="text-small text-muted">
          {p.champion ? 'Number 1 this week' : p.week.rank ? `#${p.week.rank} this week` : 'Not ranked this week'} ·{' '}
          {p.all.rank ? `#${p.all.rank} all time` : 'Not ranked yet'}
        </p>
        {p.player.subjects ? (
          <div className="flex flex-col items-center gap-2">
            {stream && <span className="rounded-full bg-mint px-3 py-1 text-label text-primary">{stream} student</span>}
            <ul aria-label="Subjects" className="flex flex-wrap justify-center gap-1.5">
              {p.player.subjects.map((s) => (
                <li key={s} className="rounded-full border border-border px-2.5 py-0.5 text-caption text-muted">
                  {SUBJECT_LABEL[s]}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-small text-muted">{mine ? 'You haven’t picked your subjects yet.' : `${first} hasn’t picked their subjects yet.`}</p>
        )}
        <div className="grid w-full grid-cols-3 gap-2">
          <Stat value={String(p.week.xp)} label="XP this week" />
          <Stat value={String(p.all.xp)} label="XP all time" />
          <Stat value={p.average === null ? '-' : `${p.average}%`} label="average" />
          <Stat value={`${p.streak.current} 🔥`} label="day streak" />
          <Stat value={String(p.streak.best)} label="best streak" />
          <Stat value={String(p.tests)} label={p.tests === 1 ? 'test taken' : 'tests taken'} />
        </div>
      </section>

      <section aria-labelledby="record-title" className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="record-title" className="text-h3">
            Challenges
          </h2>
          {p.winRate !== null && <span className="text-label text-primary">{p.winRate}% win rate</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={String(r.wins)} label={r.wins === 1 ? 'win' : 'wins'} />
          <Stat value={String(r.losses)} label={r.losses === 1 ? 'loss' : 'losses'} />
          <Stat value={String(r.draws)} label={r.draws === 1 ? 'draw' : 'draws'} />
        </div>
        {!mine && (
          <p className="text-body break-words">
            {played === 0
              ? 'You haven’t played each other yet.'
              : `You vs ${p.player.name}: ${v.wins} win${v.wins === 1 ? '' : 's'}, ${v.losses} loss${v.losses === 1 ? '' : 'es'}${v.draws ? `, ${v.draws} draw${v.draws === 1 ? '' : 's'}` : ''}.`}
          </p>
        )}
      </section>

      <section aria-labelledby="recent-title" className="flex flex-col gap-2">
        <h2 id="recent-title" className="px-1 text-label text-muted">
          Recent games
        </h2>
        {games === 0 ? (
          <p className="rounded-md border border-border bg-surface p-5 text-body text-muted">{mine ? 'No challenges finished yet.' : `${first} hasn’t finished a challenge yet.`}</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
            {p.recent.map((g) => {
              const opp = players.get(g.opponent)
              const oppName = g.opponent === uid ? 'you' : (opp?.name ?? 'a student')
              const label = challengeLabel({ subject: g.subject, question_ids: g.questionIds })
              const row = (
                <>
                  <Avatar name={opp?.name ?? 'Student'} url={opp?.avatarUrl} size={36} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body font-semibold">vs {oppName}</span>
                    <span className="truncate text-small text-muted">
                      {label} · {dayFmt.format(new Date(g.at))}
                    </span>
                  </div>
                  <span className="shrink-0 text-body font-semibold tabular-nums">
                    {g.score} : {g.theirScore}
                  </span>
                  <span className={cx('w-14 shrink-0 rounded-full py-0.5 text-center text-caption', RESULT[g.result].className)}>{RESULT[g.result].text}</span>
                </>
              )
              // Only the two players can open a challenge, so other people's games are shown but not linked.
              const canOpen = mine || g.opponent === uid
              return (
                <li key={g.id}>
                  {canOpen ? (
                    <Link href={`/compete/${g.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-3">{row}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        {!mine && (
          <NeedsInternet className="sm:flex-1 [&_button]:w-full">
            <ChallengeButton
              opponentId={id}
              opponentName={p.player.name}
              big
              subjects={SUBJECTS.filter((s) => counts[s] >= 5)}
              theirSubjects={p.player.subjects}
              mySubjects={players.get(uid)?.subjects ?? null}
            />
          </NeedsInternet>
        )}
        <ButtonLink href="/compete" variant="secondary" size="lg" className="sm:flex-1">
          Back to leaderboard
        </ButtonLink>
      </div>
    </div>
  )
}
