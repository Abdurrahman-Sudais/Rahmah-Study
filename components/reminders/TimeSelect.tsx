'use client'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/lib/cx'
import { formatReminderTime, isReminderTime, nearestReminderTime } from '@/lib/reminders'

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
/** Hour numbers sit on a ring this far from the middle, as a % of the clock's width. */
const RING = 39

const parts = (time: string) => {
  const [h, m] = time.split(':')
  return { hour: Number(h) % 12 || 12, minute: m, pm: Number(h) >= 12 }
}
const join = (hour: number, minute: string, pm: boolean) => `${String((hour % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${minute}`

/** Reminder time, on the hour or half hour, Nigeria time: a button that opens a clock face. */
export function TimeSelect({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(value)
  const [angle, setAngle] = useState(0)
  const { hour, minute, pm } = parts(draft)

  /** Moves the hand the short way round, e.g. 11 to 1 passes 12. */
  function pick(time: string) {
    const next = nearestReminderTime(time)
    const { hour: h } = parts(next)
    const target = (h % 12) * 30
    setDraft(next)
    setAngle((a) => a + ((((target - a) % 360) + 540) % 360) - 180)
  }
  function open() {
    pick(value)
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
          <p className="text-display tabular" aria-live="polite">
            {formatReminderTime(draft)}
          </p>

          <div role="group" aria-label="Hour" className="relative aspect-square w-full max-w-[256px] rounded-full bg-subtle">
            <span
              aria-hidden="true"
              className="absolute bottom-1/2 left-1/2 w-0.5 origin-bottom rounded-full bg-primary transition-transform duration-300 ease-out"
              style={{ height: `${RING - 8}%`, transform: `translateX(-50%) rotate(${angle}deg)` }}
            />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
            {HOURS.map((h, i) => {
              const a = (i * Math.PI) / 6
              const on = h === hour
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${h} ${pm ? 'pm' : 'am'}`}
                  disabled={!isReminderTime(join(h, '00', pm))}
                  onClick={() => pick(join(h, minute, pm))}
                  className={cx(
                    'absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-body tabular transition-colors disabled:opacity-30',
                    on ? 'bg-primary font-semibold text-on-primary' : 'enabled:hover:bg-mint',
                  )}
                  // Rounded so the server and the browser print the same numbers.
                  style={{ left: `${(50 + RING * Math.sin(a)).toFixed(2)}%`, top: `${(50 - RING * Math.cos(a)).toFixed(2)}%` }}
                >
                  {h}
                </button>
              )
            })}
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            <Pair
              label="Minutes"
              options={[
                { text: ':00', on: minute === '00', pick: () => pick(join(hour, '00', pm)) },
                { text: ':30', on: minute === '30', pick: () => pick(join(hour, '30', pm)) },
              ]}
            />
            <Pair
              label="Morning or evening"
              options={[
                { text: 'am', on: !pm, pick: () => pick(join(hour, minute, false)) },
                { text: 'pm', on: pm, pick: () => pick(join(hour, minute, true)) },
              ]}
            />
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

/** Two choices side by side, one always on. */
function Pair({ label, options }: { label: string; options: { text: string; on: boolean; pick: () => void }[] }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-md bg-subtle p-1">
      {options.map((o) => (
        <button
          key={o.text}
          type="button"
          aria-pressed={o.on}
          onClick={o.pick}
          className={cx('h-11 rounded-sm text-label tabular transition-colors', o.on ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink')}
        >
          {o.text}
        </button>
      ))}
    </div>
  )
}
