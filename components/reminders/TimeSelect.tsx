import { formatReminderTime, REMINDER_TIMES } from '@/lib/reminders'

/** Reminder time, every half hour, Nigeria time. */
export function TimeSelect({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 rounded-md border border-border-strong bg-surface px-3 text-body text-ink disabled:opacity-60"
    >
      {REMINDER_TIMES.map((t) => (
        <option key={t} value={t}>
          {formatReminderTime(t)}
        </option>
      ))}
    </select>
  )
}
