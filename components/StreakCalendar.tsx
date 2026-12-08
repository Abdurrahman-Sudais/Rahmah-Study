import Link from 'next/link'
import { Icon } from '@/components/ui/Icon'
import { addDays, monthCalendar } from '@/lib/streak'
import { cx } from '@/lib/cx'

export function StreakCalendar({ month, practised, today }: { month: string; practised: string[]; today: string }) {
  const weeks = monthCalendar(month + '-01', practised, today)
  const label = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00Z'))
  const prev = addDays(month + '-01', -1).slice(0, 7)
  const next = addDays(month + '-01', 31).slice(0, 7)
  const hasNext = next <= today.slice(0, 7)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-body font-semibold" id="cal-label">
          {label}
        </h3>
        <div className="flex gap-1">
          <Link href={`/progress?m=${prev}`} scroll={false} aria-label="Previous month" className="grid size-11 place-items-center rounded-md hover:bg-subtle">
            <Icon name="chevron-left" />
          </Link>
          {hasNext ? (
            <Link href={`/progress?m=${next}`} scroll={false} aria-label="Next month" className="grid size-11 place-items-center rounded-md hover:bg-subtle">
              <Icon name="chevron-right" />
            </Link>
          ) : (
            <span className="grid size-11 place-items-center text-border" aria-hidden="true">
              <Icon name="chevron-right" />
            </span>
          )}
        </div>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-1" aria-labelledby="cal-label">
        <thead>
          <tr>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <th key={d} scope="col" className="text-caption font-medium text-muted">
                <abbr title={d} className="no-underline">
                  {d[0]}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((d) => (
                <td key={d.key} className="p-0 text-center">
                  {d.inMonth ? (
                    <span
                      className={cx(
                        'mx-auto grid aspect-square w-full max-w-10 place-items-center rounded-sm text-small tabular',
                        d.practised ? 'bg-primary font-semibold text-on-primary' : d.isFuture ? 'text-border-strong' : 'bg-subtle text-muted',
                        d.isToday && 'ring-2 ring-rose ring-offset-1 ring-offset-surface',
                      )}
                    >
                      {d.day}
                      <span className="sr-only">{d.practised ? ', practised' : ''}{d.isToday ? ', today' : ''}</span>
                    </span>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-4 text-caption text-muted">
        <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] bg-primary" aria-hidden="true" /> Practised</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] ring-2 ring-rose" aria-hidden="true" /> Today</span>
      </div>
    </div>
  )
}
