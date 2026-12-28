import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { NeedsInternet } from '@/components/Offline'
import { StartTestButton } from '@/components/test/StartTestButton'
import type { TopicScore } from '@/lib/topics'
import { SUBJECT_LABEL } from '@/lib/types'

/** The topics a student gets wrong most, each with its notes and a short test on just that topic. */
export function WeakTopics({
  topics,
  title = 'Topics to work on',
  blurb = 'Where most of your marks are being lost. Read the notes, then test just that topic.',
}: {
  topics: TopicScore[]
  title?: string
  blurb?: string
}) {
  if (topics.length === 0) return null
  return (
    <Card className="flex flex-col gap-4" aria-labelledby="weak-title">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-rose-tint text-rose" aria-hidden="true">
          <Icon name="target" size={22} />
        </span>
        <div className="min-w-0">
          <h2 id="weak-title" className="text-h3">
            {title}
          </h2>
          <p className="text-small text-muted">{blurb}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-3">
        {topics.map((t) => (
          <li key={`${t.subject}:${t.order}`} className="flex flex-col gap-3 rounded-md border border-border p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="text-caption text-muted">{SUBJECT_LABEL[t.subject]}</span>
                <span className="text-body font-semibold">{t.title}</span>
              </div>
              <span className="shrink-0 text-label text-wrong tabular">
                {t.percent}% <span className="text-caption text-muted">of {t.answered}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/study/${t.subject}/${t.order}`} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border-strong px-3 text-label hover:bg-subtle">
                <Icon name="book-open" size={16} /> Read notes
              </Link>
              <NeedsInternet>
                <StartTestButton body={{ subjects: [t.subject], topic: t.order, count: 20, minutes: 15 }} className="min-h-11">
                  Practise this topic
                </StartTestButton>
              </NeedsInternet>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
