import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/data'
import { loadBoard, loadPlayers, myChallenges, stateFor, winnerOf, type ChallengeRow } from '@/lib/compete-data'
import { XP, type Period } from '@/lib/compete'
import { Avatar } from '@/components/ui/Avatar'
import { ButtonLink } from '@/components/ui/Button'
import { NeedsInternet } from '@/components/Offline'
import { cx } from '@/lib/cx'
import { SUBJECT_LABEL, type TestSubject } from '@/lib/types'
import { ChallengeButton, DeclineButton } from './CompeteClient'

export const metadata: Metadata = { title: 'Compete' }
export const dynamic = 'force-dynamic'

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default async function CompetePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams
  const period: Period = p === 'all' ? 'all' : 'week'
  const { uid } = await requireUser()
  const [board, players, challenges] = await Promise.all([loadBoard(period), loadPlayers(), myChallenges(uid)])
  const me = players.get(uid)
  const nameOf = (id: string) => players.get(id)?.name ?? 'A student'
  const other = (c: ChallengeRow) => (c.challenger === uid ? c.opponent : c.challenger)

  const now = new Date()
  const yourTurn = challenges.filter((c) => stateFor(c, uid, now) === 'your-turn')
  const waiting = challenges.filter((c) => stateFor(c, uid, now) === 'their-turn')
  const finished = challenges.filter((c) => stateFor(c, uid, now) === 'done').slice(0, 5)

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Compete</h1>
        <p className="text-body text-muted">
          1 XP for every right answer in practice. Win a challenge for {XP.win} XP, or draw for {XP.draw}.
        </p>
      </div>

      {yourTurn.length > 0 && (
        <section aria-labelledby="turn-title" className="flex flex-col gap-2">
          <h2 id="turn-title" className="px-1 text-label text-muted">
            Your turn
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-md border-2 border-primary bg-surface">
            {yourTurn.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar name={nameOf(other(c))} url={players.get(other(c))?.avatarUrl} size={40} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-semibold">{c.challenger === uid ? `Your challenge to ${nameOf(c.opponent)}` : `${nameOf(c.challenger)} challenged you`}</span>
                  <span className="text-small text-muted">{SUBJECT_LABEL[c.subject as TestSubject] ?? 'Quiz'}</span>
                </div>
                <div className="flex gap-2">
                  {c.opponent === uid && <DeclineButton id={c.id} />}
                  <ButtonLink href={`/compete/${c.id}`} variant="primary">
                    Play
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="board-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="board-title" className="text-h3">
            Leaderboard
          </h2>
          <nav aria-label="Leaderboard period" className="flex gap-1 rounded-full bg-subtle p-1">
            {(['week', 'all'] as const).map((x) => (
              <Link
                key={x}
                href={x === 'week' ? '/compete' : '/compete?p=all'}
                aria-current={period === x ? 'page' : undefined}
                className={cx('min-h-9 rounded-full px-4 py-1.5 text-label transition-colors', period === x ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
              >
                {x === 'week' ? 'This week' : 'All time'}
              </Link>
            ))}
          </nav>
        </div>
        {me && !me.visible && (
          <p className="rounded-md bg-subtle p-4 text-small">
            You’re hidden from the leaderboard, so nobody can challenge you. <Link href="/settings" className="font-semibold text-primary underline underline-offset-4">Change this in your profile</Link>.
          </p>
        )}
        {board.length === 0 ? (
          <p className="rounded-md border border-border bg-surface p-5 text-body text-muted">Nobody’s on the board yet. Answer some questions to get on it!</p>
        ) : (
          <ol className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
            {board.map((r) => {
              const mine = r.id === uid
              return (
                <li key={r.id} className={cx('flex items-center gap-3 px-4 py-3', mine && 'bg-mint')}>
                  <span className="w-8 shrink-0 text-center text-h3 tabular-nums" aria-label={`Rank ${r.rank}`}>
                    {MEDAL[r.rank] ?? r.rank}
                  </span>
                  <Avatar name={r.name} url={r.avatarUrl} size={40} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body font-semibold">
                      {r.name}
                      {mine && <span className="font-normal text-muted"> (you)</span>}
                    </span>
                    <span className="text-small text-muted">
                      {r.xp} XP{r.wins > 0 && ` · ${r.wins} win${r.wins === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  {!mine && (
                    <NeedsInternet>
                      <ChallengeButton opponentId={r.id} opponentName={r.name} />
                    </NeedsInternet>
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {(waiting.length > 0 || finished.length > 0) && (
        <section aria-labelledby="recent-title" className="flex flex-col gap-2">
          <h2 id="recent-title" className="px-1 text-label text-muted">
            Your challenges
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
            {[...waiting, ...finished].map((c) => {
              const w = winnerOf(c)
              const iAmC = c.challenger === uid
              const mineScore = iAmC ? c.c_score : c.o_score
              const theirScore = iAmC ? c.o_score : c.c_score
              const won = w && w !== 'draw' && (w === 'challenger') === iAmC
              const label = !w ? `Waiting for ${nameOf(other(c))}` : w === 'draw' ? 'Draw' : won ? 'You won 🏆' : `${nameOf(other(c))} won`
              return (
                <li key={c.id}>
                  <Link href={`/compete/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                    <Avatar name={nameOf(other(c))} url={players.get(other(c))?.avatarUrl} size={36} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className={cx('text-body font-semibold', won && 'text-primary')}>{label}</span>
                      <span className="text-small text-muted">
                        vs {nameOf(other(c))} · {SUBJECT_LABEL[c.subject as TestSubject] ?? 'Quiz'}
                      </span>
                    </div>
                    {w && (
                      <span className="text-h3 tabular-nums">
                        {mineScore ?? 0} : {theirScore ?? 0}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
