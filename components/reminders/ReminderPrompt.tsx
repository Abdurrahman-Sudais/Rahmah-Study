'use client'
import { useEffect, useState, useTransition } from 'react'
import { saveReminder } from '@/app/(app)/settings/actions'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { formatReminderTime } from '@/lib/reminders'
import { PUSH_HELP, pushState, turnOnPush } from './push-client'

const LATER_KEY = 'rpr-reminder-later'
const LATER_MS = 7 * 86_400_000

const snoozed = () => {
  try {
    return Date.now() - Number(localStorage.getItem(LATER_KEY) ?? 0) < LATER_MS
  } catch {
    return false
  }
}

/**
 * On Home: offers reminders to someone who hasn't decided yet, or asks to set up this phone when reminders are on
 * (e.g. the admin turned them on) but the phone has no permission. Hidden if they turned reminders off themselves.
 */
export function ReminderPrompt({ enabled, time, decided }: { enabled: boolean; time: string; decided: boolean }) {
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState('')
  const [done, setDone] = useState(false)
  const [pending, start] = useTransition()

  useEffect(() => {
    if (decided && !enabled) return
    pushState()
      .then((s) => {
        if (s === 'on') {
          // Phones change their push address now and then, so keep the server's copy fresh. No prompt: already allowed.
          if (enabled && navigator.onLine) turnOnPush()
        } else if (s === 'off' && !snoozed()) setShow(true)
      })
      .catch(() => {})
  }, [decided, enabled])

  if (!show) return null

  const turnOn = () =>
    start(async () => {
      try {
        const state = await turnOnPush()
        if (state !== 'on') return setMsg(PUSH_HELP[state])
        if (!enabled && !(await saveReminder(true, time)).ok) return setMsg(PUSH_HELP.failed)
        setDone(true)
        setMsg(`Done. We’ll remind you at ${formatReminderTime(time)} on days you haven’t practised.`)
      } catch {
        setMsg(PUSH_HELP.failed)
      }
    })
  const later = () => {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now()))
    } catch {}
    setShow(false)
  }

  return (
    <Card className="mb-5 flex flex-col gap-3" aria-labelledby="reminder-prompt-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="bell" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="reminder-prompt-title" className="text-body font-semibold">
            {enabled ? 'Let this phone show your study reminders' : 'Want a daily study reminder?'}
          </h2>
          <p className="text-small text-muted">A nudge at {formatReminderTime(time)}, only on days you haven’t practised. You can change the time in Settings.</p>
        </div>
      </div>
      <p role="status" className="text-small">
        {msg}
      </p>
      {!done && (
        <div className="flex gap-3">
          <Button variant="primary" onClick={turnOn} disabled={pending}>
            {pending ? 'Turning on…' : 'Turn on'}
          </Button>
          <Button variant="ghost" onClick={later}>
            Not now
          </Button>
        </div>
      )}
    </Card>
  )
}
