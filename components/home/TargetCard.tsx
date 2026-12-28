import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import type { TargetProgress } from '@/lib/target'
import { SUBJECT_LABEL } from '@/lib/types'

/** Her UTME target against her full JAMB mocks. Without a target it asks for one. */
export function TargetCard({ progress, course }: { progress: TargetProgress | null; course: string | null }) {
  if (!progress) {
    return (
      <Card className="flex items-center gap-3" aria-labelledby="target-title">
        <Badge />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="target-title" className="text-h3">
            Set a UTME target
          </h2>
          <p className="text-small text-muted">Pick the score you need and your mocks get measured against it.</p>
        </div>
        <Link href="/settings#target" className="shrink-0 rounded-md border border-border-strong px-3 py-2 text-label hover:bg-subtle">
          Set target
        </Link>
      </Card>
    )
  }
  const { target, best, latest, toGo, focus } = progress
  const pct = best === null ? 0 : Math.min(100, Math.round((best / target) * 100))
  return (
    <Card className="flex flex-col gap-3" aria-labelledby="target-title">
      <div className="flex items-center gap-3">
        <Badge />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id="target-title" className="text-h3">
            Aiming for {target}
          </h2>
          {course && <p className="truncate text-small text-muted">{course}</p>}
        </div>
        <Link href="/settings#target" className="min-h-11 shrink-0 content-center text-small font-semibold text-primary underline-offset-4 hover:underline">
          Change
        </Link>
      </div>
      {best === null ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-small text-muted">Take a full JAMB mock to see where you stand.</p>
          <Link href="/practice#mock" className="rounded-md bg-primary px-4 py-2 text-label text-on-primary">
            Take a mock
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-h1 tabular">{best}</span>
            <span className="text-small text-muted">best mock, out of 400</span>
          </div>
          <div
            className="h-3 overflow-hidden rounded-full bg-subtle"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={target}
            aria-valuenow={Math.min(best, target)}
            aria-label={`Best mock ${best} of a ${target} target`}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-small">
            {toGo === 0 ? `You’ve reached ${target} in a mock. Keep it there.` : `${toGo} more point${toGo === 1 ? '' : 's'} to go.`}
            {latest !== null && latest !== best && <span className="text-muted">{` Latest mock: ${latest}.`}</span>}
          </p>
          {focus && toGo !== 0 && (
            <p className="text-small text-muted">
              Most marks are waiting in <span className="font-semibold text-ink">{SUBJECT_LABEL[focus.subject]}</span> ({focus.score}/100 last mock).
            </p>
          )}
        </>
      )}
    </Card>
  )
}

function Badge() {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
      <Icon name="trophy" size={22} />
    </span>
  )
}
