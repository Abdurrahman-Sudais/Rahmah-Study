import Link from 'next/link'
import { stateFor, winnerOf, type ChallengeRow, type Player } from '@/lib/compete-data'
import { challengeLabel, challengeSubjects, XP, type BoardRow, type Period } from '@/lib/compete'
import { Avatar } from '@/components/ui/Avatar'
import { ButtonLink } from '@/components/ui/Button'
import { NeedsInternet } from '@/components/Offline'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { cx } from '@/lib/cx'
import type { Subject } from '@/lib/types'
import { ChallengeButton, DeclineButton } from '@/app/(app)/compete/CompeteClient'

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export function CompeteView({
  period,
  uid,
  board,
  players,
  challenges,
  subjects,
  champions = new Set<string>(),
}: {
  period: Period
  uid: string
  board: (BoardRow & { rank: number })[]
  players: Map<string, Player>
  challenges: ChallengeRow[]
  /** Subjects with enough questions for a challenge. */
  subjects?: readonly Subject[]
  /** Who is first this week: they get the blue tick. */
  champions?: Set<string>
}) {
  const me = players.get(uid)
  const nameOf = (id: string) => players.get(id)?.name ?? 'A student'
  const other = (c: ChallengeRow) => (c.challenger === uid ? c.opponent : c.challenger)
  const badge = (id: string) => (champions.has(id) ? <VerifiedBadge /> : null)
  // A challenge in a subject they don't take: they can see why it might be hard before they decide.
  const notMine = (c: ChallengeRow) => Boolean(me?.subjects) && challengeSubjects(c).some((s) => !me?.subjects?.includes(s))

  const now = new Date()
  const yourTurn = challenges.filter((c) => stateFor(c, uid, now) === 'your-turn')
  const waiting = challenges.filter((c) => stateFor(c, uid, now) === 'their-turn')
  const finished = challenges.filter((c) => stateFor(c, uid, now) === 'done').slice(0, 5)

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Compete</h1>
        <p className="text-body text-muted">
          1 XP for every right answer in practice, and {XP.win} XP for winning a challenge. A draw earns nothing.
        </p>
      </div>

      {yourTurn.length > 0 && (
        <section aria-labelledby="turn-title" className="flex flex-col gap-2">
          <h2 id="turn-title" className="px-1 text-label text-muted">
            Your turn
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-md border-2 border-primary bg-surface">
            {yourTurn.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={nameOf(other(c))} url={players.get(other(c))?.avatarUrl} size={40} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-center text-body font-semibold">
                      <span className="truncate">{c.challenger === uid ? `To ${nameOf(c.opponent)}` : nameOf(c.challenger)}</span>
                      {badge(other(c))}
                    </span>
                    <span className="truncate text-small text-muted">{c.challenger === uid ? 'Your challenge: play your turn' : 'challenged you'}</span>
                    <span className="mt-1 w-fit max-w-full rounded-full bg-mint px-2.5 py-0.5 text-caption text-primary break-words">{challengeLabel(c)}</span>
                    {c.opponent === uid && notMine(c) && <span className="mt-1 text-caption text-muted">Not one of your subjects</span>}
                  </div>
                </div>
                <div className="flex shrink-0 justify-end gap-2">
                  {c.opponent === uid && !c.o_started_at && <DeclineButton id={c.id} />}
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
                <li key={r.id} className={cx('flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4', mine && 'bg-mint')}>
                  <span className="w-7 shrink-0 text-center text-h3 tabular-nums" aria-label={`Rank ${r.rank}`}>
                    {MEDAL[r.rank] ?? r.rank}
                  </span>
                  <Link href={`/compete/u/${r.id}`} className="-my-1 flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 hover:opacity-80">
                    <Avatar name={r.name} url={r.avatarUrl} size={40} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="flex min-w-0 items-center text-body font-semibold">
                        <span className="truncate">{r.name}</span>
                        {badge(r.id)}
                        {mine && <span className="shrink-0 font-normal text-muted">&nbsp;(you)</span>}
                      </span>
                      <span className="truncate text-small text-muted">
                        {r.xp} XP{r.wins > 0 && ` · ${r.wins} win${r.wins === 1 ? '' : 's'}`}
                      </span>
                    </div>
                  </Link>
                  {!mine && (
                    <NeedsInternet>
                      <ChallengeButton opponentId={r.id} opponentName={r.name} subjects={subjects} theirSubjects={players.get(r.id)?.subjects ?? null} mySubjects={me?.subjects ?? null} />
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
                      <span className={cx('truncate text-body font-semibold', won && 'text-primary')}>{label}</span>
                      <span className="truncate text-small text-muted">
                        vs {nameOf(other(c))} · {challengeLabel(c)}
                      </span>
                    </div>
                    {w && (
                      <span className="shrink-0 text-h3 tabular-nums">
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
