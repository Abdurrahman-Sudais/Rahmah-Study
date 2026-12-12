'use client'
import { useState, useTransition } from 'react'
import { sendTestReminder, setStudentReminder } from '@/app/admin/actions'
import { TimeSelect } from '@/components/reminders/TimeSelect'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Toggle } from '@/components/ui/Toggle'
import { formatReminderTime, type ReminderSettings } from '@/lib/reminders'

/** The admin's control of one student's reminder: on/off, time, and a test message. */
export function ReminderAdminCard({ id, name, reminder }: { id: string; name: string; reminder: ReminderSettings & { phones: number } }) {
  const [enabled, setEnabled] = useState(reminder.enabled)
  const [time, setTime] = useState(reminder.time)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  function save(on: boolean, at: string) {
    const before = { enabled, time }
    setEnabled(on)
    setTime(at)
    setMsg(null)
    start(async () => {
      const ok = await setStudentReminder(id, on, at).then((r) => r.ok, () => false)
      if (!ok) {
        setEnabled(before.enabled)
        setTime(before.time)
      }
      setMsg(ok ? { ok, text: on ? `Saved. ${name} will be reminded at ${formatReminderTime(at)}.` : `Reminders are off for ${name}.` } : { ok, text: 'Couldn’t save. Try again.' })
    })
  }

  function test() {
    setMsg(null)
    start(async () => {
      const sent = await sendTestReminder(id).then((r) => r.sent, () => 0)
      setMsg(sent ? { ok: true, text: 'Test sent. It should arrive in a few seconds.' } : { ok: false, text: 'The test wasn’t delivered. Ask them to open the app and turn reminders on again.' })
    })
  }

  return (
    <Card className="flex flex-col gap-4" aria-labelledby="admin-reminder-title">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="admin-reminder-title" className="text-h3">
            Study reminders
          </h2>
          <p className="text-small text-muted">
            {reminder.phones
              ? `${reminder.phones} ${reminder.phones === 1 ? 'phone' : 'phones'} set up. Sent only on days without a test.`
              : `No phone set up yet. ${name} must open the app and allow notifications first.`}
          </p>
        </div>
        <Toggle checked={enabled} onChange={(v) => !pending && save(v, time)} label={`Study reminders for ${name}`} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="admin-reminder-time" className="text-body">
          Time (Nigeria)
        </label>
        <TimeSelect id="admin-reminder-time" value={time} disabled={pending || !enabled} onChange={(t) => save(true, t)} />
        <Button variant="secondary" disabled={pending || !reminder.phones} onClick={test}>
          Send a test now
        </Button>
      </div>
      <p role="status" className={msg?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {pending ? 'Working…' : msg?.text}
      </p>
    </Card>
  )
}
