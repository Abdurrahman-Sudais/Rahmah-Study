// Small hand-rolled charts for the admin dashboard (no chart library: keeps the bundle tiny).
// Single series each, so no legend: the card title says what's plotted. Hover/focus shows a tooltip; every chart
// has a table view underneath for exact numbers and screen readers.
import Link from 'next/link'
import type { DayMinutes } from '@/lib/admin-stats'
import { cx } from '@/lib/cx'

const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'narrow', timeZone: 'UTC' })
const keyDate = (key: string) => new Date(key + 'T00:00:00Z')

/** A clean axis top: 15, 30, 60, 90, 120 … minutes. */
export function niceMinutesMax(max: number): number {
  if (max <= 15) return 15
  if (max <= 30) return 30
  if (max <= 60) return 60
  return Math.ceil(max / 30) * 30
}

function Tooltip({ children }: { children: React.ReactNode }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm bg-ink px-2 py-1 text-caption text-surface group-hover:block group-focus-visible:block"
    >
      {children}
    </span>
  )
}

function GridLines({ ticks, format }: { ticks: number[]; format: (n: number) => string }) {
  const top = ticks.at(-1)!
  return (
    <>
      {ticks.map((t) => (
        <div key={t} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(t / top) * 100}%`, transform: 'translateY(50%)' }}>
          <span className="w-8 shrink-0 text-right text-caption text-muted tabular">{format(t)}</span>
          <span className="h-px flex-1 bg-border" />
        </div>
      ))}
    </>
  )
}

/** Minutes studied per day (sum of test durations), one column per day, oldest → newest. */
export function MinutesChart({ daily, title, compact }: { daily: DayMinutes[]; title: string; compact?: boolean }) {
  const top = niceMinutesMax(Math.max(0, ...daily.map((d) => d.minutes)))
  const maxDay = daily.reduce((m, d) => (d.minutes > m.minutes ? d : m), daily[0])
  const total = daily.reduce((n, d) => n + d.minutes, 0)
  const many = daily.length > 14
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-label">{title}</span>
        <span className="text-caption text-muted tabular">{total} min total</span>
      </figcaption>
      <div className={cx('relative', compact ? 'h-28' : 'mt-3 h-40')}>
        <GridLines ticks={[0, top / 2, top]} format={(n) => String(n)} />
        <div className="absolute inset-y-0 left-10 right-0 flex items-end">
          {daily.map((d) => {
            const h = (d.minutes / top) * 100
            const label = `${dayFmt.format(keyDate(d.day))}: ${d.minutes} min, ${d.tests} ${d.tests === 1 ? 'test' : 'tests'}`
            return (
              <div key={d.day} tabIndex={0} aria-label={label} className="group relative flex h-full flex-1 items-end justify-center outline-none focus-visible:bg-subtle">
                {d.minutes > 0 && (
                  <span className="relative block w-[70%] max-w-6 rounded-t-[4px] bg-primary group-hover:bg-primary-hover" style={{ height: `${Math.max(h, 2)}%` }}>
                    {d === maxDay && !compact && (
                      <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-caption text-ink tabular">{d.minutes}</span>
                    )}
                  </span>
                )}
                <Tooltip>{label}</Tooltip>
              </div>
            )
          })}
        </div>
      </div>
      <div className="ml-10 flex" aria-hidden="true">
        {daily.map((d, i) => {
          const date = keyDate(d.day)
          const show = !many || i === daily.length - 1 || date.getUTCDate() % 5 === 0
          return (
            <span key={d.day} className="flex-1 text-center text-caption text-muted tabular">
              {show ? (many ? date.getUTCDate() : weekdayFmt.format(date)) : ''}
            </span>
          )
        })}
      </div>
      <details className="text-small">
        <summary className="cursor-pointer text-caption text-muted hover:text-ink">Show as table</summary>
        <table className="mt-2 w-full text-left tabular">
          <thead className="text-caption text-muted">
            <tr>
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">Minutes</th>
              <th className="py-1 text-right font-medium">Tests</th>
            </tr>
          </thead>
          <tbody>
            {[...daily].reverse().map((d) => (
              <tr key={d.day} className="border-t border-border">
                <td className="py-1">{dayFmt.format(keyDate(d.day))}</td>
                <td className="py-1 text-right">{d.minutes}</td>
                <td className="py-1 text-right">{d.tests}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

const shortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })

/** Score (%) of each of the last tests, oldest → newest. Each dot opens that test. */
export function ScoreTrend({ points, hrefFor }: { points: { id: string; at: string; percent: number; label: string }[]; hrefFor: (id: string) => string }) {
  if (points.length === 0) return <p className="text-small text-muted">No tests yet.</p>
  const x = (i: number) => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100)
  const last = points.at(-1)!
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-label">Score per test</span>
        <span className="text-caption text-muted">Last {points.length} tests</span>
      </figcaption>
      <div className="relative h-40">
        <GridLines ticks={[0, 50, 100]} format={(n) => `${n}%`} />
        <div className="absolute inset-y-0 left-12 right-12">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            <polyline
              points={points.map((p, i) => `${x(i)},${100 - p.percent}`).join(' ')}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map((p, i) => {
            const label = `${shortFmt.format(new Date(p.at))}, ${p.label}: ${p.percent}%`
            return (
              <Link
                key={p.id}
                href={hrefFor(p.id)}
                aria-label={`${label}. Open this test`}
                className="group absolute grid size-6 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full outline-none"
                style={{ left: `${x(i)}%`, bottom: `${p.percent}%` }}
              >
                <span className="size-2.5 rounded-full bg-primary ring-2 ring-surface group-hover:size-3.5 group-focus-visible:size-3.5" />
                <Tooltip>{label}</Tooltip>
              </Link>
            )
          })}
          <span
            className="absolute -translate-y-1/2 pl-3 text-caption text-ink tabular"
            style={{ left: `${x(points.length - 1)}%`, bottom: `${last.percent}%`, transform: 'translateY(50%)' }}
            aria-hidden="true"
          >
            {last.percent}%
          </span>
        </div>
      </div>
      <div className="ml-12 mr-12 flex justify-between text-caption text-muted tabular" aria-hidden="true">
        <span>{shortFmt.format(new Date(points[0].at))}</span>
        {points.length > 1 && <span>{shortFmt.format(new Date(last.at))}</span>}
      </div>
    </figure>
  )
}
