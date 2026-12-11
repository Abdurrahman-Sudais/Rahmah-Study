import Link from 'next/link'
import { SUBJECT_ABBREV, SUBJECT_LABEL, type Subject } from '@/lib/types'

/** Figma "Subject Card": tap to set up a test in that subject. Bar = best score. No questions yet = "Coming soon". */
export function SubjectCard({ subject, best, comingSoon }: { subject: Subject; best: number | null; comingSoon?: boolean }) {
  const inner = (
    <>
      <span className="grid size-10 place-items-center rounded-[10px] bg-mint text-label text-primary" aria-hidden="true">
        {SUBJECT_ABBREV[subject]}
      </span>
      <span className="text-body font-semibold text-ink">{SUBJECT_LABEL[subject]}</span>
      <span className="text-small text-muted">{comingSoon ? 'Coming soon' : best === null ? 'Not tried yet' : `Best: ${best}%`}</span>
      <span className="h-1.5 w-full overflow-hidden rounded-[3px] bg-subtle" aria-hidden="true">
        <span className="block h-full rounded-[3px] bg-primary animate-grow-x" style={{ width: `${best ?? 0}%` }} />
      </span>
    </>
  )
  if (comingSoon)
    return <div className="flex flex-col gap-2 rounded-md border border-dashed border-border bg-surface p-4 opacity-60">{inner}</div>
  return (
    <Link
      href={`/practice?subject=${subject}`}
      className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4 transition duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-sm active:translate-y-0 active:scale-[0.98]"
      aria-label={`${SUBJECT_LABEL[subject]}, best score ${best === null ? 'none yet' : best + ' percent'}. Practise ${SUBJECT_LABEL[subject]}`}
    >
      {inner}
    </Link>
  )
}
