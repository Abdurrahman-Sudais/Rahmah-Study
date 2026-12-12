'use client'
import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/lib/cx'
import { formatReminderTime, isReminderTime, nearestReminderTime } from '@/lib/reminders'

type Face = 'hour' | 'minute'
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = HOURS.map((h) => String((h % 12) * 5).padStart(2, '0')) // 00, 05 … 55
/** Numbers sit on a ring this far from the middle, as a % of the clock's width. */
const RING = 39

const parts = (time: string) => {
  const [h, m] = time.split(':')
  return { hour: Number(h) % 12 || 12, minute: m, pm: Number(h) >= 12 }
}
const join = (hour: number, minute: string, pm: boolean) => `${String((hour % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${minute}`

/** Reminder time, to the nearest 5 minutes, Nigeria time: a button that opens a clock face. */
export function TimeSelect({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(value)
  const [angle, setAngle] = useState(0)
  const [face, setFace] = useState<Face>('hour')
  const { hour, minute, pm } = parts(draft)

  /** Sets the time and shows a face. The hand moves the short way round, e.g. 11 to 1 passes 12. */
  function pick(time: string, show: Face = face) {
    const next = nearestReminderTime(time)
    const p = parts(next)
    const target = show === 'hour' ? (p.hour % 12) * 30 : Number(p.minute) * 6
    setDraft(next)
    setFace(show)
    setAngle((a) => a + ((((target - a) % 360) + 540) % 360) - 180)
  }
  function open() {
    pick(value, 'hour')
    ref.current?.showModal()
  }
  function done() {
    ref.current?.close()
    if (draft !== value) onChange(draft)
  }

  return (
    <>
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={open}
        aria-haspopup="dialog"
        aria-label={`Reminder time, ${formatReminderTime(value)}. Change`}
        className="inline-flex h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-4 text-body font-semibold text-ink tabular transition hover:bg-mint active:scale-[0.98] disabled:opacity-60"
      >
        <Icon name="clock" size={18} className="text-primary" /> {formatReminderTime(value)}
      </button>

      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto w-[calc(100%-32px)] max-w-[340px] rounded-lg border border-border bg-surface p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col items-center gap-5 p-5">
          <h2 id={`${id}-title`} className="text-label text-muted">
            Remind at
          </h2>
          <div className="flex items-center gap-1 text-display tabular">
            <Part on={face === 'hour'} label={`Hour, ${hour}. Change`} onClick={() => pick(draft, 'hour')}>
              {hour}
            </Part>
            <span aria-hidden="true">:</span>
            <Part on={face === 'minute'} label={`Minutes, ${minute}. Change`} onClick={() => pick(draft, 'minute')}>
              {minute}
            </Part>
            <span className="pl-2 text-h2 text-muted">{pm ? 'pm' : 'am'}</span>
          </div>
          <p className="sr-only" aria-live="polite">
            {formatReminderTime(draft)}
          </p>

          <div role="group" aria-label={face === 'hour' ? 'Hour' : 'Minutes'} className="relative aspect-square w-full max-w-[256px] rounded-full bg-subtle">
            <span
              aria-hidden="true"
              className="absolute bottom-1/2 left-1/2 w-0.5 origin-bottom rounded-full bg-primary transition-transform duration-300 ease-out"
              style={{ height: `${RING - 8}%`, transform: `translateX(-50%) rotate(${angle}deg)` }}
            />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
            {face === 'hour'
              ? HOURS.map((h, i) => (
                  <Num
                    key={`h${h}`}
                    turn={i / 12}
                    on={h === hour}
                    label={`${h} ${pm ? 'pm' : 'am'}`}
                    disabled={!isReminderTime(join(h, '00', pm))}
                    // Choosing the hour turns the clock over to the minutes.
                    onClick={() => pick(join(h, minute, pm), 'minute')}
                  >
                    {h}
                  </Num>
                ))
              : MINUTES.map((m, i) => (
                  <Num key={`m${m}`} turn={i / 12} on={m === minute} label={`${m} minutes`} focus={m === minute} onClick={() => pick(join(hour, m, pm))}>
                    {m}
                  </Num>
                ))}
          </div>

          <div role="group" aria-label="Morning or evening" className="grid w-full grid-cols-2 gap-1 rounded-md bg-subtle p-1">
            {[false, true].map((p) => (
              <button
                key={String(p)}
                type="button"
                aria-pressed={p === pm}
                onClick={() => pick(join(hour, minute, p))}
                className={cx('h-11 rounded-sm text-label transition-colors', p === pm ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink')}
              >
                {p ? 'pm' : 'am'}
              </button>
            ))}
          </div>

          <div className="flex w-full gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => ref.current?.close()}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={done}>
              Set time
            </Button>
          </div>
        </div>
      </dialog>
    </>
  )
}

/** The hour or the minutes in the big time at the top: tap to set that part. */
function Part({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cx('min-w-16 rounded-md px-2 py-1 text-center transition-colors', on ? 'bg-mint text-primary' : 'text-ink hover:bg-subtle')}
    >
      {children}
    </button>
  )
}

/** A number on the clock face. `turn` is how far round it sits: 0 is the top, 0.5 the bottom. */
function Num({ turn, on, label, disabled, focus, onClick, children }: { turn: number; on: boolean; label: string; disabled?: boolean; focus?: boolean; onClick: () => void; children: ReactNode }) {
  const a = turn * 2 * Math.PI
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      disabled={disabled}
      // The hour that was just pressed is gone, so keyboard users carry on from the minutes.
      autoFocus={focus}
      onClick={onClick}
      className={cx(
        'absolute grid size-11 -translate-x-1/2 -translate-y-1/2 animate-fade place-items-center rounded-full text-body tabular transition-colors disabled:text-muted/40',
        on ? 'bg-primary font-semibold text-on-primary' : 'enabled:hover:bg-mint',
      )}
      // Rounded so the server and the browser print the same numbers.
      style={{ left: `${(50 + RING * Math.sin(a)).toFixed(2)}%`, top: `${(50 - RING * Math.cos(a)).toFixed(2)}%` }}
    >
      {children}
    </button>
  )
}
