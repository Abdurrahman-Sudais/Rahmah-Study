import { ButtonLink } from '@/components/ui/Button'
import { NeedsInternet } from '@/components/Offline'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { LogoMark } from '@/components/ui/Logo'
import { ScoreRing } from '@/components/ScoreRing'
import { ShareResult } from '@/components/ShareResult'
import { WeakTopics } from '@/components/WeakTopics'
import type { TopicScore } from '@/lib/topics'
import { SubjectBars } from '@/components/SubjectBars'
import type { AttemptRow } from '@/lib/data'
import { formatDuration, resultMessage } from '@/lib/messages'
import { percent } from '@/lib/scoring'
import { isMockAttempt, utmeBand, utmeScore } from '@/lib/mock'
import { attemptLabel, attemptSubjects, SUBJECT_LABEL, SUBJECTS } from '@/lib/types'

/** 04 Results (no Figma frame yet — designed from the system). */
export function ResultsView({
  a,
  name,
  personalBest,
  reviewHref,
  topics = [],
}: {
  a: AttemptRow
  name: string
  personalBest: boolean
  reviewHref?: string
  /** Topics this test showed she's weak in. */
  topics?: TopicScore[]
}) {
  const pct = percent(a.correct, a.total)
  const msg = resultMessage(pct, name)
  const skippedOrWrong = a.total - a.correct
  const label = attemptLabel(a)
  const rows = SUBJECTS.filter((s) => a.by_subject?.[s]).map((s) => {
    const r = a.by_subject[s]!
    return { subject: s, percent: percent(r.correct, r.total), detail: `${r.correct}/${r.total} · ${percent(r.correct, r.total)}%` }
  })
  const mock = isMockAttempt(a)
  const share = {
    name,
    label: mock ? 'JAMB mock' : label,
    correct: a.correct,
    total: a.total,
    utme: mock ? utmeScore(a.by_subject).total : null,
    parts: rows.length > 1 ? (mock ? utmeScore(a.by_subject).parts.map((p) => ({ label: SUBJECT_LABEL[p.subject], value: `${p.score}/100` })) : rows.map((r) => ({ label: SUBJECT_LABEL[r.subject], value: `${r.percent}%` }))) : [],
    date: new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(a.created_at)),
  }
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5 lg:grid lg:max-w-none lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-5">
        <section className="flex flex-col items-center gap-4 rounded-md border border-border bg-surface p-6 text-center" aria-labelledby="result-title">
          <LogoMark size={40} />
          <div className="flex flex-col gap-1">
            <h1 id="result-title" className="text-h1">
              {msg.title}
            </h1>
            <p className="text-body text-muted">{msg.sub}</p>
          </div>
          <ScoreRing correct={a.correct} total={a.total} />
          {mock && <UtmeScore by={a.by_subject} />}
          {personalBest && (
            <p className="inline-flex items-center gap-2 rounded-full bg-rose-tint px-3 py-1 text-label text-ink">
              <Icon name="sparkles" size={16} className="text-rose" /> New personal best in {label}
            </p>
          )}
        </section>
        <div className="flex flex-col gap-3">
          <NeedsInternet label="Review needs internet">
            <ButtonLink href={reviewHref ?? `/review/${a.id}`} variant="primary" size="lg" className="w-full">
              <Icon name="eye" size={20} /> Review answers
            </ButtonLink>
          </NeedsInternet>
          <ButtonLink href={`/practice?subjects=${attemptSubjects(a).join(',')}`} variant="secondary" size="lg" className="w-full">
            <Icon name="rotate-ccw" size={20} /> Try again
          </ButtonLink>
          <ShareResult data={share} />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <dl className="grid grid-cols-3 gap-3">
          <Stat label="Time taken" value={formatDuration(a.duration_s)} />
          <Stat label="Correct" value={String(a.correct)} />
          <Stat label="To review" value={String(skippedOrWrong)} />
        </dl>
        <Card className="flex flex-col gap-4" aria-labelledby="breakdown-title">
          <div className="flex items-baseline justify-between">
            <h2 id="breakdown-title" className="text-h3">
              {a.subject === 'mix' ? 'By subject' : label}
            </h2>
            <span className="text-small text-muted">{label}</span>
          </div>
          <SubjectBars rows={rows} />
        </Card>
        <WeakTopics topics={topics} title="What this test showed" blurb="The topics you missed most here. Read the notes, then test just that topic." />
        <p className="text-small text-muted">
          {new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(a.created_at))}
          {a.time_limit_s ? ` · ${a.time_limit_s / 60}-minute limit` : ''}
        </p>
      </div>
    </div>
  )
}

function UtmeScore({ by }: { by: AttemptRow['by_subject'] }) {
  const { total, parts } = utmeScore(by)
  return (
    <div className="flex w-full flex-col gap-2 rounded-md bg-mint p-4 text-left">
      <p className="text-caption uppercase text-muted">JAMB score estimate</p>
      <p className="text-display tabular text-primary">
        {total}
        <span className="text-h3 text-muted">/400</span>
      </p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-small">
        {parts.map((p) => (
          <li key={p.subject} className="flex justify-between gap-2">
            <span className="truncate">{SUBJECT_LABEL[p.subject]}</span>
            <span className="tabular">{p.score}/100</span>
          </li>
        ))}
      </ul>
      <p className="text-small">{utmeBand(total)}</p>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-md border border-border bg-surface p-3 sm:p-4">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-body font-semibold tabular sm:text-h3">{value}</dd>
    </div>
  )
}
