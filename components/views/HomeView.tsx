import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { LogoMark } from '@/components/ui/Logo'
import { SubjectCard } from '@/components/ui/SubjectCard'
import { ButtonLink } from '@/components/ui/Button'
import { Greeting } from '@/components/Greeting'
import { TargetCard } from '@/components/home/TargetCard'
import { MistakesCard } from '@/components/home/MistakesCard'
import { WeakTopics } from '@/components/WeakTopics'
import type { TargetProgress } from '@/lib/target'
import type { TopicScore } from '@/lib/topics'
import { daysUntil } from '@/lib/messages'
import { CORE_SUBJECTS, type Subject } from '@/lib/types'
import { cx } from '@/lib/cx'

export interface HomeViewProps {
  name: string
  dateLine: string
  serverHour: number
  jambDate: string | null
  today: string
  streak: { current: number; practisedToday: boolean }
  week: { key: string; label: string; practised: boolean; isToday: boolean }[]
  best: Record<Subject, number | null>
  /** Questions per subject; a subject with none is shown as Coming soon. */
  counts?: Record<Subject, number>
  /** The subjects they chose; the original six if not given. */
  mine?: readonly Subject[]
  /** Her UTME target against her mocks; null when she hasn't set one. Undefined hides the card. */
  target?: { progress: TargetProgress | null; course: string | null }
  /** Questions she last got wrong or skipped. */
  mistakes?: number
  /** Her weakest topic, if she has one below 60%. */
  weakTopic?: TopicScore | null
}

/** 01 Home (Figma frame "01 Home"). */
export function HomeView({ name, dateLine, serverHour, jambDate, today, streak, week, best, counts, mine = CORE_SUBJECTS, target, mistakes = 0, weakTopic }: HomeViewProps) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <section className="flex flex-col gap-1" aria-label="Greeting">
        <p className="text-caption uppercase text-muted">{dateLine}</p>
        <Greeting name={name} serverHour={serverHour} />
      </section>

      <JambCountdown jambDate={jambDate} today={today} name={name} />

      <Card className="flex flex-col gap-3" aria-labelledby="streak-title">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-md bg-rose-tint text-rose" aria-hidden="true">
            <Icon name="flame" size={24} />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="streak-title" className="text-h3">
              {streak.current === 0 ? 'Start a study streak' : `${streak.current}-day study streak`}
            </h2>
            <p className="text-small text-muted">
              {streak.practisedToday
                ? 'You’ve practised today. Lovely work 🌱'
                : streak.current > 0
                  ? `Practise today to make it ${streak.current + 1} 🌱`
                  : 'One test today starts it 🌱'}
            </p>
          </div>
        </div>
        <ol className="flex justify-between" aria-label="Last 7 days">
          {week.map((d) => (
            <li key={d.key} className="flex flex-col items-center gap-1">
              <span
                className={cx(
                  'grid size-8 place-items-center rounded-full',
                  d.practised ? 'bg-primary text-on-primary' : 'border border-border bg-surface',
                  d.isToday && !d.practised && 'border-2 border-primary',
                )}
              >
                {d.practised && <Icon name="check" size={16} />}
                <span className="sr-only">{`${d.key}${d.isToday ? ' (today)' : ''}: ${d.practised ? 'practised' : 'not practised'}`}</span>
              </span>
              <span className={cx('text-caption', d.isToday ? 'text-primary' : 'text-muted')} aria-hidden="true">
                {d.label}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {target && <TargetCard progress={target.progress} course={target.course} />}
      {weakTopic && <WeakTopics topics={[weakTopic]} title="Your weakest topic" blurb="Where most of your marks are being lost right now." />}
      <MistakesCard count={mistakes} />

      <section className="flex flex-col gap-4" aria-labelledby="subjects-title">
        <div className="flex items-center justify-between">
          <h2 id="subjects-title" className="text-h3">Your subjects</h2>
          <Link href="/settings#subjects" className="min-h-11 content-center text-small font-semibold text-primary underline-offset-4 hover:underline">
            Change
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
          {mine.map((s) => (
            <SubjectCard key={s} subject={s} best={best[s]} comingSoon={counts ? !counts[s] : false} />
          ))}
        </div>
      </section>

      <ButtonLink href="/practice" variant="primary" size="lg" className="w-full">
        Start practising
      </ButtonLink>
      <ButtonLink href="/study" variant="secondary" size="lg" className="w-full">
        Read study notes
      </ButtonLink>
    </div>
  )
}

function JambCountdown({ jambDate, today, name }: { jambDate: string | null; today: string; name: string }) {
  if (!jambDate) {
    return (
      <section className="flex flex-col gap-3 rounded-md bg-primary p-5 text-on-primary" aria-label="Days to JAMB">
        <p className="text-caption uppercase opacity-80">Days to JAMB</p>
        <p className="text-body">Add your exam date and I’ll count down with you, {name}.</p>
        <Link href="/settings#jamb-date" className="self-start rounded-md bg-surface px-4 py-2 text-label text-primary">
          Set JAMB date
        </Link>
      </section>
    )
  }
  const left = daysUntil(jambDate, today)
  const examLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(jambDate + 'T00:00:00Z'),
  )
  // Bar fills over the final year before the exam.
  const fill = Math.min(100, Math.max(4, Math.round(((365 - Math.max(0, left)) / 365) * 100)))
  return (
    <section className="flex flex-col gap-2 rounded-md bg-primary p-5 text-on-primary" aria-label="Days to JAMB">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-caption uppercase opacity-80">Days to JAMB</p>
          <p className="flex items-baseline gap-2">
            <span className="text-display tabular">{Math.max(0, left)}</span>
            <span className="text-body-lg">{left === 1 ? 'day' : 'days'}</span>
          </p>
        </div>
        <span className="grid size-14 place-items-center rounded-md bg-mint" aria-hidden="true">
          <LogoMark size={48} />
        </span>
      </div>
      <p className="flex items-center gap-2 text-small opacity-90">
        <Icon name="calendar" size={16} /> UTME · {examLabel}
      </p>
      <div className="h-1.5 overflow-hidden rounded-[3px] bg-white/20" aria-hidden="true">
        <div className="h-full rounded-[3px] bg-rose" style={{ width: `${fill}%` }} />
      </div>
      <p className="text-small opacity-90">
        {left > 0 ? `You’ve got this, ${name}. One topic at a time.` : left === 0 ? `Today’s the day, ${name}. You’re ready. 🌹` : `Exam done — proud of you, ${name}. Update the date in Settings.`}
      </p>
    </section>
  )
}
