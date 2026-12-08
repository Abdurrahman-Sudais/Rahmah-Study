import { formatClock } from '@/lib/messages'
import { cx } from '@/lib/cx'
import { Icon } from './Icon'

/** Figma "Countdown Timer": mint normally, red under 5 minutes. Presentational; the runner owns the clock. */
export function CountdownTimer({ secondsLeft, className }: { secondsLeft: number; className?: string }) {
  const warn = secondsLeft < 5 * 60
  const mins = Math.ceil(secondsLeft / 60)
  return (
    <div
      role="timer"
      aria-label={`Time left: ${mins} minute${mins === 1 ? '' : 's'}`}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-2 tabular',
        warn ? 'bg-wrong-tint text-wrong ring-[1.5px] ring-inset ring-wrong' : 'bg-mint text-primary',
        className,
      )}
    >
      <Icon name="clock" size={18} />
      <span className="text-timer" aria-hidden="true">
        {formatClock(secondsLeft)}
      </span>
    </div>
  )
}
