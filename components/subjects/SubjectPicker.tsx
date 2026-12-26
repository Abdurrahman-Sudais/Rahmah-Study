'use client'
import { useState } from 'react'
import { SubjectIcon } from '@/components/ui/SubjectIcon'
import { SUBJECTS, SUBJECT_GROUPS, SUBJECT_LABEL, type Subject } from '@/lib/types'
import { cx } from '@/lib/cx'

/** Pick your subjects: a quick pick per combination, then tap subjects on or off. Sends them as "subjects" form fields. */
export function SubjectPicker({ initial }: { initial: readonly Subject[] }) {
  const [picked, setPicked] = useState<Subject[]>([...initial])
  const has = (s: Subject) => picked.includes(s)
  const toggle = (s: Subject) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))
  const same = (list: readonly Subject[]) => list.length === picked.length && list.every(has)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick picks">
        {SUBJECT_GROUPS.map((g) => (
          <button
            key={g.name}
            type="button"
            aria-pressed={same(g.subjects)}
            onClick={() => setPicked([...g.subjects])}
            className={cx(
              'min-h-10 rounded-full border px-4 text-small font-semibold transition-colors',
              same(g.subjects) ? 'border-primary bg-primary text-on-primary' : 'border-border-strong text-ink hover:bg-subtle',
            )}
          >
            {g.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2" role="group" aria-label="Subjects">
        {SUBJECTS.map((s) => (
          <label
            key={s}
            className={cx(
              'flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-md border px-3 transition-colors',
              has(s) ? 'border-primary bg-mint' : 'border-border hover:bg-subtle',
            )}
          >
            <input type="checkbox" name="subjects" value={s} checked={has(s)} onChange={() => toggle(s)} className="size-4 shrink-0 accent-[var(--color-primary)]" />
            <SubjectIcon subject={s} className="shrink-0 text-primary" />
            <span className="min-w-0 text-body [overflow-wrap:anywhere]">{SUBJECT_LABEL[s]}</span>
          </label>
        ))}
      </div>
      <p className="text-small text-muted" aria-live="polite">
        {picked.length === 0 ? 'Pick at least one subject.' : `${picked.length} subject${picked.length === 1 ? '' : 's'} picked. You can change this any time in Profile.`}
      </p>
    </div>
  )
}
