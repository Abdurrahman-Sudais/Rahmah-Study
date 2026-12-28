import Link from 'next/link'
import { dateKey, daysBetween } from '@/lib/streak'
import { Avatar as PhotoAvatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { SourceTag } from '@/components/ui/SourceTag'
import { MinutesChart, ScoreTrend } from '@/components/admin/Charts'
import { formatStudyTime, relativeDay, subjectLabel, testLabel, type AdminAttempt } from '@/lib/admin-stats'
import type { AttemptQuestion, StudentWithStats } from '@/lib/admin-data'
import { formatDuration } from '@/lib/messages'
import { percent } from '@/lib/scoring'
import { CHOICES } from '@/lib/types'
import { cx } from '@/lib/cx'
import { MathText } from '@/components/MathText'
import { QuestionImage } from '@/components/test/QuestionImage'

const TZ = 'Africa/Lagos'
const whenFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

export const studentHref = (id: string) => `/admin/students/${id}`
export const attemptHref = (id: string) => `/admin/tests/${id}`

function Avatar({ name, url, size = 'md' }: { name: string; url: string | null; size?: 'md' | 'lg' }) {
  return <PhotoAvatar name={name} url={url} size={size === 'lg' ? 56 : 44} className="border-2" />
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-h3 whitespace-nowrap tabular">{value}</dd>
      {hint && <dd className="text-caption text-muted">{hint}</dd>}
    </div>
  )
}

const pct = (p: number | null) => (p === null ? '–' : `${p}%`)
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

function ScorePill({ p }: { p: number }) {
  // Green for 50%+, neutral below. Red is kept for wrong answers only.
  return <span className={cx('inline-block min-w-12 rounded-full px-2 py-0.5 text-center text-label tabular', p >= 50 ? 'bg-mint text-primary' : 'bg-subtle text-ink')}>{p}%</span>
}

// ───────────────────────────── Overview ─────────────────────────────

export function AdminOverview({ students, today }: { students: StudentWithStats[]; today: string }) {
  const recent = students
    .flatMap((s) => s.attempts.slice(0, 15).map((a) => ({ a, s })))
    .sort((x, y) => y.a.created_at.localeCompare(x.a.created_at))
    .slice(0, 15)
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-h1">Dashboard</h1>
        <p className="text-body text-muted">Every student on the shared question bank. Time counts submitted tests; days are Nigeria time.</p>
      </header>

      <StudentCounts students={students} today={today} />

      {students.length === 0 ? (
        <Card>
          <p className="text-body text-muted">No students yet. They appear here after they first sign in to their app.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {students.map((s) => (
            <StudentCard key={s.id} s={s} today={today} />
          ))}
        </div>
      )}

      <Card className="flex flex-col gap-4" aria-labelledby="recent-title">
        <h2 id="recent-title" className="text-h3">
          Recent tests
        </h2>
        {recent.length === 0 ? <p className="text-small text-muted">No tests submitted yet.</p> : <TestTable rows={recent.map(({ a, s }) => ({ a, who: s.name }))} linkWho />}
      </Card>
    </div>
  )
}

/** Head count at a glance: how many students, how many are new, and how many are actually practising. */
function StudentCounts({ students, today }: { students: StudentWithStats[]; today: string }) {
  const day = (iso: string | null) => (iso ? dateKey(new Date(iso)) : null)
  const within = (iso: string | null, n: number) => {
    const d = day(iso)
    return d !== null && daysBetween(d, today) < n
  }
  const items = [
    { label: 'Students', value: students.length, note: 'in both apps' },
    { label: 'New this week', value: students.filter((s) => within(s.joined, 7)).length, note: 'joined in the last 7 days' },
    { label: 'Active this week', value: students.filter((s) => s.stats.weekTests > 0).length, note: 'took a test in 7 days' },
    { label: 'Practised today', value: students.filter((s) => day(s.stats.lastActive) === today).length, note: 'took a test today' },
  ]
  return (
    <section aria-label="Student numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((x, i) => (
        <Card key={x.label} className={cx('flex min-w-0 flex-col gap-1', i === 0 && 'border-primary bg-mint')}>
          <span className="text-small font-semibold text-muted">{x.label}</span>
          <span className="text-display tabular-nums">{x.value}</span>
          <span className="text-small text-muted">{x.note}</span>
        </Card>
      ))}
    </section>
  )
}

function StudentCard({ s, today }: { s: StudentWithStats; today: string }) {
  const st = s.stats
  const active = relativeDay(st.lastActive, today)
  return (
    <Card className="flex min-w-0 flex-col gap-5" aria-labelledby={`s-${s.id}`}>
      <div className="flex items-center gap-3">
        <Avatar name={s.name} url={s.avatarUrl} />
        <div className="min-w-0 flex-1 basis-48">
          <h2 id={`s-${s.id}`} className="text-h3 truncate">
            {s.name}
          </h2>
          <p className="truncate text-small text-muted">{s.email}</p>
        </div>
        <span className={cx('shrink-0 rounded-full px-2 py-1 text-caption', active === 'Today' ? 'bg-mint text-primary' : 'bg-subtle text-muted')}>
          {!st.lastActive ? 'No tests yet' : active === 'Today' || active === 'Yesterday' ? `Active ${active.toLowerCase()}` : `Last active ${active}`}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="This week" value={formatStudyTime(st.weekSeconds)} hint={`${st.weekTests} ${st.weekTests === 1 ? 'test' : 'tests'}`} />
        <Stat label="All time" value={formatStudyTime(st.totalSeconds)} hint={`${st.tests} ${st.tests === 1 ? 'test' : 'tests'}`} />
        <Stat label="Average score" value={pct(st.averagePercent)} hint={st.lastPercent === null ? undefined : `Last test ${st.lastPercent}%`} />
        <Stat label="Best score" value={pct(st.bestPercent)} />
        <Stat label="Streak" value={days(st.streak.current)} hint={`Best ${days(st.streak.best)}`} />
        <Stat label="Weakest subject" value={st.weakest ? subjectLabel(st.weakest) : '–'} />
      </dl>

      <MinutesChart daily={st.daily} title="Minutes per day, last 14 days" compact />

      <Link href={studentHref(s.id)} className="inline-flex items-center gap-1 self-start text-label text-primary hover:underline">
        Full progress for {s.name} <Icon name="chevron-right" size={16} />
      </Link>
    </Card>
  )
}

function TestTable({ rows, linkWho }: { rows: { a: AdminAttempt; who?: string }[]; linkWho?: boolean }) {
  const showWho = rows.some((r) => r.who)
  return (
    <>
      {/* Phones: one compact row per test. */}
      <ul className="flex flex-col md:hidden">
        {rows.map(({ a, who }) => (
          <li key={a.id} className="border-t border-border first:border-t-0">
            <Link href={attemptHref(a.id)} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label">
                  {who ? `${who} · ` : ''}
                  {testLabel(a)} · {a.total} Qs
                </span>
                <span className="block text-caption text-muted tabular">
                  {whenFmt.format(new Date(a.created_at))} · {formatDuration(a.duration_s)}
                </span>
              </span>
              <span className="text-small tabular">
                {a.correct}/{a.total}
              </span>
              <ScorePill p={percent(a.correct, a.total)} />
              <Icon name="chevron-right" size={16} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
      <table className="w-full text-left text-small tabular">
        <thead className="text-caption text-muted">
          <tr>
            {showWho && <th className="py-2 pr-3 font-medium">Student</th>}
            <th className="py-2 pr-3 font-medium">Test</th>
            <th className="py-2 pr-3 font-medium">When</th>
            <th className="py-2 pr-3 text-right font-medium">Score</th>
            <th className="py-2 pr-3 text-right font-medium">Time taken</th>
            <th className="py-2 font-medium">
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, who }) => {
            const p = percent(a.correct, a.total)
            return (
              <tr key={a.id} className="border-t border-border">
                {showWho && <td className="py-3 pr-3 font-semibold">{linkWho ? <Link href={studentHref(a.user_id)}>{who}</Link> : who}</td>}
                <td className="py-3 pr-3">
                  {testLabel(a)} · {a.total} Qs
                </td>
                <td className="py-3 pr-3 text-muted">{whenFmt.format(new Date(a.created_at))}</td>
                <td className="py-3 pr-3 text-right whitespace-nowrap">
                  <span className="mr-2">
                    {a.correct}/{a.total}
                  </span>
                  <ScorePill p={p} />
                </td>
                <td className="py-3 pr-3 text-right whitespace-nowrap">
                  {formatDuration(a.duration_s)}
                  {a.time_limit_s ? <span className="text-muted"> / {Math.round(a.time_limit_s / 60)}m</span> : null}
                </td>
                <td className="py-3 text-right">
                  <Link href={attemptHref(a.id)} className="inline-flex items-center gap-1 text-label text-primary hover:underline" aria-label={`Open ${testLabel(a)} test from ${whenFmt.format(new Date(a.created_at))}`}>
                    Answers <Icon name="chevron-right" size={16} />
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </div>
    </>
  )
}

function SubjectAverages({ rows }: { rows: { subject: string; percent: number; answered: number }[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => (
        <li key={r.subject} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-body font-semibold">{subjectLabel(r.subject)}</span>
            <span className="text-small text-muted tabular">
              {r.percent}% · {r.answered} Qs
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-subtle" role="img" aria-label={`${subjectLabel(r.subject)}: ${r.percent} percent`}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${r.percent}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

// ───────────────────────────── One student ─────────────────────────────

export function StudentDetail({
  s,
  today,
  renameAction,
  reminder,
}: {
  s: StudentWithStats
  today: string
  renameAction?: (form: FormData) => Promise<void>
  reminder?: React.ReactNode
}) {
  const st = s.stats
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className="inline-flex items-center gap-1 self-start text-label text-muted hover:text-ink">
        <Icon name="chevron-left" size={16} /> All students
      </Link>

      <header className="flex flex-wrap items-center gap-4">
        <Avatar name={s.name} url={s.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="text-h1">{s.name}’s progress</h1>
          <p className="text-small text-muted break-words [overflow-wrap:anywhere]">
            {s.email} · last test {relativeDay(st.lastActive, today).toLowerCase()}
            {s.jambDate ? ` · JAMB on ${dateFmt.format(new Date(s.jambDate + 'T00:00:00Z'))}` : ''}
          </p>
        </div>
        {renameAction && (
          <form action={renameAction} className="flex w-full items-center gap-2 sm:w-auto">
            <input type="hidden" name="id" value={s.id} />
            <label htmlFor="rename" className="sr-only">
              Display name
            </label>
            <input
              id="rename"
              name="name"
              defaultValue={s.name}
              maxLength={40}
              required
              className="h-10 min-w-0 flex-1 rounded-sm border-[1.5px] border-border bg-surface px-3 text-body sm:w-36 sm:flex-none"
            />
            <button type="submit" className="h-10 rounded-sm border-[1.5px] border-border-strong px-3 text-label hover:bg-subtle">
              Rename
            </button>
          </form>
        )}
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Time this week" value={formatStudyTime(st.weekSeconds)} hint={`${st.weekTests} ${st.weekTests === 1 ? 'test' : 'tests'}`} />
        <Stat label="Time all together" value={formatStudyTime(st.totalSeconds)} hint={`${st.tests} ${st.tests === 1 ? 'test' : 'tests'} on ${days(st.daysActive)}`} />
        <Stat label="Average score" value={pct(st.averagePercent)} hint={st.bestPercent === null ? undefined : `Best ${st.bestPercent}%`} />
        <Stat label="Streak" value={days(st.streak.current)} hint={`Best ${days(st.streak.best)}`} />
      </dl>

      {reminder}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <MinutesChart daily={st.daily} title={`Minutes per day, last ${st.daily.length} days`} />
        </Card>
        <Card>
          <ScoreTrend points={st.trend} hrefFor={attemptHref} />
        </Card>
      </div>

      <Card className="flex flex-col gap-4" aria-labelledby="subj-title">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="subj-title" className="text-h3">
            Average score per subject
          </h2>
          {st.weakest && <span className="text-small text-muted">Needs most work: {subjectLabel(st.weakest)}</span>}
        </div>
        {st.subjects.length ? (
          <SubjectAverages rows={st.subjects} />
        ) : (
          <p className="text-small text-muted">No subject data yet.</p>
        )}
      </Card>

      <Card className="flex flex-col gap-4" aria-labelledby="hist-title">
        <h2 id="hist-title" className="text-h3">
          All tests ({s.attempts.length})
        </h2>
        {s.attempts.length ? <TestTable rows={s.attempts.map((a) => ({ a }))} /> : <p className="text-small text-muted">No tests yet.</p>}
      </Card>
    </div>
  )
}

// ───────────────────────────── One test ─────────────────────────────

export function AttemptDetail({ a, who, questions }: { a: AdminAttempt; who: { id: string; name: string }; questions: AttemptQuestion[] }) {
  const p = percent(a.correct, a.total)
  const wrong = questions.filter((q) => q.chosen && !q.isCorrect).length
  const skipped = questions.filter((q) => !q.chosen).length
  return (
    <div className="flex flex-col gap-6">
      <Link href={studentHref(who.id)} className="inline-flex items-center gap-1 self-start text-label text-muted hover:text-ink">
        <Icon name="chevron-left" size={16} /> {who.name}’s progress
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-h1">
          {who.name} · {testLabel(a)}
        </h1>
        <p className="text-small text-muted">{whenFmt.format(new Date(a.created_at))}</p>
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Score" value={`${a.correct}/${a.total}`} hint={`${p}%`} />
        <Stat label="Time taken" value={formatDuration(a.duration_s)} hint={a.time_limit_s ? `of ${Math.round(a.time_limit_s / 60)} min` : undefined} />
        <Stat label="Wrong" value={String(wrong)} />
        <Stat label="Skipped" value={String(skipped)} />
      </dl>
      {questions.length === 0 ? (
        <Card>
          <p className="text-small text-muted">The answers for this test weren’t found.</p>
        </Card>
      ) : (
        <ol className="flex flex-col gap-3">
          {questions.map((q, i) => (
            <li key={q.id}>
              <Card className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-label">Q{i + 1}</span>
                  <SourceTag source={q.source} />
                  <span className="text-caption text-muted">{subjectLabel(q.subject)}</span>
                  <span className={cx('ml-auto inline-flex items-center gap-1 text-label', q.isCorrect ? 'text-primary' : q.chosen ? 'text-wrong' : 'text-muted')}>
                    <Icon name={q.isCorrect ? 'check' : q.chosen ? 'x' : 'chevron-right'} size={16} />
                    {q.isCorrect ? 'Right' : q.chosen ? 'Wrong' : 'Skipped'}
                  </span>
                </div>
                <p className="text-body"><MathText text={q.question} /></p>
                <QuestionImage id={q.id} />
                <ul className="grid gap-1 sm:grid-cols-2">
                  {CHOICES.map((c) => {
                    const isAnswer = c === q.answer
                    const isWrongPick = c === q.chosen && !isAnswer
                    return (
                      <li
                        key={c}
                        className={cx(
                          'flex gap-2 rounded-sm px-3 py-2 text-small',
                          isAnswer ? 'bg-mint font-semibold text-ink' : isWrongPick ? 'bg-wrong-tint text-ink' : 'text-muted',
                        )}
                      >
                        <span className="font-semibold">{c}.</span>
                        <span className="flex-1"><MathText text={q.options[c]} /></span>
                        {isAnswer && <span className="text-caption text-primary">{c === q.chosen ? 'Their answer ✓' : 'Correct'}</span>}
                        {isWrongPick && <span className="text-caption text-wrong">Their answer</span>}
                      </li>
                    )
                  })}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
