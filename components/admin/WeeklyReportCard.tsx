'use client'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { pushState, turnOnPush, type PushState } from '@/components/reminders/push-client'
import { sendWeeklyReportNow } from '@/app/admin/actions'

/** Every Sunday at 6 pm the admin's phones get a one-glance summary of each student's week. */
export function WeeklyReportCard() {
  const [state, setState] = useState<PushState | 'failed' | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    pushState().then(setState).catch(() => setState('unsupported'))
  }, [])

  async function turnOn() {
    setBusy(true)
    setState(await turnOnPush())
    setBusy(false)
  }
  async function preview() {
    setBusy(true)
    const { sent } = await sendWeeklyReportNow().catch(() => ({ sent: -1 }))
    setNote(sent > 0 ? `Sent to ${sent} ${sent === 1 ? 'phone' : 'phones'}.` : sent === 0 ? 'No phone is set up yet. Tap “Get it on this phone” first.' : 'Couldn’t send. Check your connection.')
    setBusy(false)
  }

  return (
    <Card className="flex flex-col gap-3" aria-labelledby="report-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="bell" />
        </span>
        <div className="min-w-0">
          <h2 id="report-title" className="text-h3">
            Weekly report
          </h2>
          <p className="text-small text-muted">Every Sunday at 6 pm: each student’s tests, study time and average for the week, as a notification.</p>
        </div>
      </div>
      <p className="text-small">
        {state === 'on'
          ? 'This phone gets the report.'
          : state === 'blocked'
            ? 'Notifications are blocked for this site. Allow them in your browser settings.'
            : state === 'unsupported'
              ? 'This browser can’t get notifications. On iPhone, add the app to your Home Screen first.'
              : state === 'failed'
                ? 'Couldn’t set this phone up. Try again.'
                : 'This phone doesn’t get it yet.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {state !== 'on' && state !== 'unsupported' && state !== 'blocked' && (
          <Button variant="primary" onClick={turnOn} disabled={busy || state === null}>
            Get it on this phone
          </Button>
        )}
        <Button variant="secondary" onClick={preview} disabled={busy}>
          Send me this week’s now
        </Button>
      </div>
      {note && (
        <p role="status" className="text-small text-primary">
          {note}
        </p>
      )}
    </Card>
  )
}
