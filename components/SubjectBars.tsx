import { SUBJECT_LABEL, type Subject } from '@/lib/types'

export function SubjectBars({ rows }: { rows: { subject: Subject; percent: number; detail: string }[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => (
        <li key={r.subject} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-body font-semibold">{SUBJECT_LABEL[r.subject]}</span>
            <span className="text-small text-muted tabular">{r.detail}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-subtle"
            role="img"
            aria-label={`${SUBJECT_LABEL[r.subject]}: ${r.percent} percent`}
          >
            <div className="h-full rounded-full bg-primary animate-grow-x" style={{ width: `${r.percent}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
