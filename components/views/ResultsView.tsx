import { ButtonLink } from '@/components/ui/Button'
import { NeedsInternet } from '@/components/Offline'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { LogoMark } from '@/components/ui/Logo'
import { ScoreRing } from '@/components/ScoreRing'
import { SubjectBars } from '@/components/SubjectBars'
import type { AttemptRow } from '@/lib/data'
import { formatDuration, resultMessage } from '@/lib/messages'
import { percent } from '@/lib/scoring'
import { attemptLabel, attemptSubjects, SUBJECTS } from '@/lib/types'

/** 04 Results (no Figma frame yet — designed from the system). */
export function ResultsView({ a, name, personalBest, reviewHref }: { a: AttemptRow; name: string; personalBest: boolean; reviewHref?: string }) {
  const pct = percent(a.correct, a.total)
  const msg = resultMessage(pct, name)
  const skippedOrWrong = a.total - a.correct
  const label = attemptLabel(a)
  const rows = SUBJECTS.filter((s) => a.by_subject?.[s]).map((s) => {
    const r = a.by_subject[s]!
    return { subject: s, percent: percent(r.correct, r.total), detail: `${r.correct}/${r.total} · ${percent(r.correct, r.total)}%` }
  })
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
        <p className="text-small text-muted">
          {new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(a.created_at))}
          {a.time_limit_s ? ` · ${a.time_limit_s / 60}-minute limit` : ''}
        </p>
      </div>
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
