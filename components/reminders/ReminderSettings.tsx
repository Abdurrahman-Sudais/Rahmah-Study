'use client'
import { useEffect, useState, useTransition } from 'react'
import { saveReminder } from '@/app/(app)/settings/actions'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { Toggle } from '@/components/ui/Toggle'
import { formatReminderTime, type ReminderSettings } from '@/lib/reminders'
import { PUSH_HELP, pushState, turnOnPush, type PushState } from './push-client'
import { TimeSelect } from './TimeSelect'

/** `bare`: drawn as a row inside a settings list instead of its own card. */
export function ReminderSettingsCard({ initial, bare = false }: { initial: ReminderSettings; bare?: boolean }) {
  const [enabled, setEnabled] = useState(initial.enabled)
  const [time, setTime] = useState(initial.time)
  const [phone, setPhone] = useState<PushState | 'failed' | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    pushState().then(setPhone, () => setPhone('unsupported'))
  }, [])

  function save(on: boolean, at: string) {
    const before = { enabled, time }
    setEnabled(on)
    setTime(at)
    setMsg(null)
    start(async () => {
      const undo = (text: string) => {
        setEnabled(before.enabled)
        setTime(before.time)
        setMsg({ ok: false, text })
      }
      try {
        // Turning it on sets up this phone first, so "on" always means something will arrive.
        if (on && !before.enabled) {
          const state = await turnOnPush()
          setPhone(state)
          if (state !== 'on') return undo(PUSH_HELP[state])
        }
        const { ok } = await saveReminder(on, at)
        if (!ok) return undo('Couldn’t save. Check your connection and try again.')
        setMsg({ ok: true, text: on ? `Saved. We’ll remind you at ${formatReminderTime(at)}.` : 'Reminders are off.' })
      } catch {
        undo('Couldn’t save. Check your connection and try again.')
      }
    })
  }

  function setUpPhone() {
    setMsg(null)
    start(async () => {
      const state = await turnOnPush().catch(() => 'failed' as const)
      setPhone(state)
      setMsg(state === 'on' ? { ok: true, text: 'This phone will get your reminders.' } : { ok: false, text: PUSH_HELP[state] })
    })
  }

  return (
    <Card className={bare ? 'flex flex-col gap-4 rounded-none border-0 bg-transparent px-4 py-3' : 'flex flex-col gap-4'} aria-labelledby="reminder-title">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="bell" />
        </span>
        <label htmlFor="reminder-on" className="flex flex-1 flex-col gap-1">
          <span id="reminder-title" className="text-body font-semibold">
            Study reminders
          </span>
          <span className="text-small text-muted">A nudge on days you haven’t practised yet</span>
        </label>
        <Toggle id="reminder-on" checked={enabled} onChange={(v) => !pending && save(v, time)} label="Study reminders" />
      </div>

      {enabled && (
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="reminder-time" className="text-body">
            Remind me at
          </label>
          <TimeSelect id="reminder-time" value={time} disabled={pending} onChange={(t) => save(true, t)} />
        </div>
      )}

      {enabled && !pending && phone && phone !== 'on' && !msg && (
        <div className="flex flex-col items-start gap-3 rounded-md bg-subtle p-4">
          <p className="text-small">{phone === 'off' ? 'Reminders are on, but this phone isn’t set up to show them yet.' : PUSH_HELP[phone]}</p>
          {phone !== 'unsupported' && phone !== 'blocked' && (
            <Button variant="primary" onClick={setUpPhone}>
              Set up this phone
            </Button>
          )}
        </div>
      )}

      <p role="status" className={msg?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {pending ? 'Saving…' : msg?.text}
      </p>
    </Card>
  )
}
