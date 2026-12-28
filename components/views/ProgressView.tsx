import Link from 'next/link'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { StreakCalendar } from '@/components/StreakCalendar'
import { SubjectBars } from '@/components/SubjectBars'
import { practiceDays, subjectRows, type AttemptRow } from '@/lib/data'
import { percent, subjectAverages, weakestSubject } from '@/lib/scoring'
import { STUDY_TZ, visibleStreak } from '@/lib/streak'
import { attemptLabel, SUBJECT_LABEL } from '@/lib/types'
import { cx } from '@/lib/cx'
import { WeakTopics } from '@/components/WeakTopics'
import { MistakesCard } from '@/components/home/MistakesCard'
import type { TopicScore } from '@/lib/topics'

export interface ProgressViewProps {
  name: string
  attempts: AttemptRow[]
  streakState: { current: number; best: number; lastDay: string | null }
  today: string
  month: string
  weakTopics?: TopicScore[]
  /** Questions she last got wrong or skipped. */
  mistakes?: number
}

/** 06 Rahmah's Progress (no Figma frame yet — designed from the system). */
export function ProgressView({ name, attempts, streakState, today, month, weakTopics = [], mistakes = 0 }: ProgressViewProps) {
  const avgs = subjectAverages(subjectRows(attempts))
  const weakest = weakestSubject(avgs)
  const totals = attempts.reduce((acc, a) => ({ c: acc.c + a.correct, t: acc.t + a.total }), { c: 0, t: 0 })
  const streak = visibleStreak(streakState, today)
  const profile = { streak_best: streakState.best }
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: STUDY_TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-h1">{name}’s Progress</h1>
        <p className="text-body text-muted">Every test you’ve taken, in one place.</p>
      </header>

      <dl className="grid grid-cols-3 gap-3">
        <Stat label="Tests taken" value={String(attempts.length)} />
        <Stat label="Average" value={totals.t ? `${percent(totals.c, totals.t)}%` : '—'} />
        <Stat label="Best streak" value={`${Math.max(profile.streak_best, streak.current)} ${profile.streak_best === 1 ? 'day' : 'days'}`} />
      </dl>

      {attempts.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-h3">Nothing here yet</h2>
          <p className="text-body text-muted">Take your first test and your scores, streak and weakest topic will show up here, {name}.</p>
          <ButtonLink href="/practice">Start practising</ButtonLink>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <div className="flex flex-col gap-5">
            {weakest && (
              <section className="flex flex-col gap-3 rounded-md border border-rose bg-rose-tint p-5" aria-labelledby="focus-title">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-md bg-surface text-rose" aria-hidden="true">
                    <Icon name="target" size={22} />
                  </span>
                  <div>
                    <p className="text-caption uppercase text-muted">Focus on this next</p>
                    <h2 id="focus-title" className="text-h3">
                      {SUBJECT_LABEL[weakest.subject]}
                    </h2>
                  </div>
                </div>
                <p className="text-body">
                  Your average is {weakest.percent}%. A short {SUBJECT_LABEL[weakest.subject]} test today could lift it.
                </p>
                <ButtonLink href={`/practice?subject=${weakest.subject}`} className="self-start">
                  Practise {SUBJECT_LABEL[weakest.subject]}
                </ButtonLink>
              </section>
            )}
            <WeakTopics topics={weakTopics} />
            <MistakesCard count={mistakes} />
            <Card className="flex flex-col gap-4" aria-labelledby="avg-title">
              <h2 id="avg-title" className="text-h3">
                Average score per subject
              </h2>
              <SubjectBars rows={avgs.map((a) => ({ subject: a.subject, percent: a.percent, detail: `${a.percent}% · ${a.answered} Qs` }))} />
            </Card>
            <Card className="flex flex-col gap-3" aria-labelledby="streak-title">
              <div className="flex items-center justify-between">
                <h2 id="streak-title" className="text-h3">
                  Study streak
                </h2>
                <span className="inline-flex items-center gap-1 text-label text-ink">
                  <Icon name="flame" size={18} className="text-rose" /> {streak.current} {streak.current === 1 ? 'day' : 'days'}
                </span>
              </div>
              <StreakCalendar month={month} practised={practiceDays(attempts)} today={today} />
            </Card>
          </div>

          <Card className="flex flex-col gap-2" aria-labelledby="history-title">
            <h2 id="history-title" className="text-h3">
              Test history
            </h2>
            <ul className="flex flex-col divide-y divide-border">
              {attempts.slice(0, 50).map((a) => {
                const p = percent(a.correct, a.total)
                return (
                  <li key={a.id}>
                    <Link href={`/results/${a.id}`} className="flex items-center gap-3 py-3 hover:bg-subtle">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body font-semibold">
                          {attemptLabel(a)} · {a.total} Qs
                        </span>
                        <span className="text-small text-muted">
                          {fmt.format(new Date(a.created_at))}
                          {/* On phones the score joins this line so the title has room. */}
                          <span className="tabular sm:hidden">
                            {' · '}
                            {a.correct}/{a.total}
                          </span>
                        </span>
                      </div>
                      <span className="hidden text-body tabular sm:inline">
                        {a.correct}/{a.total}
                      </span>
                      <span className={cx('w-14 rounded-full px-2 py-1 text-center text-label tabular', p >= 70 ? 'bg-mint text-primary' : 'bg-subtle text-ink')}>{p}%</span>
                      <Icon name="chevron-right" size={18} className="text-muted" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-h3 tabular">{value}</dd>
    </div>
  )
}
