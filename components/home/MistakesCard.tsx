import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { NeedsInternet } from '@/components/Offline'
import { StartTestButton } from '@/components/test/StartTestButton'
import { MISTAKE_TEST_SIZE } from '@/lib/mistakes'

/** "My mistakes": the questions she got wrong or skipped the last time she saw them, as a retry test. */
export function MistakesCard({ count }: { count: number }) {
  if (count === 0) return null
  const n = Math.min(count, MISTAKE_TEST_SIZE)
  return (
    <Card className="flex flex-col gap-3" aria-labelledby="mistakes-title">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-rose-tint text-rose" aria-hidden="true">
          <Icon name="rotate-ccw" size={22} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="mistakes-title" className="text-h3">
            My mistakes
          </h2>
          <p className="text-small text-muted">
            {count} question{count === 1 ? '' : 's'} you got wrong or skipped last time. Get one right and it comes off the list.
          </p>
        </div>
      </div>
      <NeedsInternet>
        <StartTestButton body={{ subjects: [], mistakes: true }} variant="secondary" className="w-full">
          {`Retry ${n === count ? (n === 1 ? 'it' : `all ${n}`) : n}`}
        </StartTestButton>
      </NeedsInternet>
    </Card>
  )
}
