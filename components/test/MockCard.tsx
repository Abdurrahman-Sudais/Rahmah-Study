'use client'
import { useState } from 'react'
import { CheckRow } from '@/components/ui/CheckRow'
import { Icon } from '@/components/ui/Icon'
import { NeedsInternet } from '@/components/Offline'
import { StartTestButton } from '@/components/test/StartTestButton'
import { MOCK, MOCK_TOTAL } from '@/lib/mock'
import { orderSubjects, SUBJECT_LABEL, SUBJECTS, type Subject } from '@/lib/types'

/** The full JAMB UTME rehearsal: English plus three subjects she picks, 180 questions, 2 hours, scored out of 400. */
export function MockCard({ counts, initial }: { counts: Record<Subject, number>; initial: Subject[] }) {
  const others = SUBJECTS.filter((s) => s !== 'english' && counts[s] > 0)
  const [picked, setPicked] = useState<Subject[]>(() => orderSubjects(initial.filter((s) => others.includes(s))).slice(0, MOCK.others))
  const ready = picked.length === MOCK.others && counts.english > 0
  // Once three are picked the list folds into one line, so Start is right there. "Change" opens it again.
  const [editing, setEditing] = useState(false)
  const folded = picked.length === MOCK.others && !editing
  const toggle = (s: Subject) => {
    const next = picked.includes(s) ? picked.filter((x) => x !== s) : picked.length < MOCK.others ? orderSubjects([...picked, s]) : picked
    setPicked(next)
    if (next.length === MOCK.others && next.length > picked.length) setEditing(false)
  }

  return (
    <section id="mock" className="flex scroll-mt-20 flex-col gap-4 rounded-md border border-border bg-surface p-4 sm:p-5" aria-labelledby="mock-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="clock" size={22} />
        </span>
        <div className="min-w-0">
          <h2 id="mock-title" className="text-h3">
            Full JAMB mock
          </h2>
          <p className="text-small text-muted">
            Just like the real UTME: Use of English ({MOCK.englishCount} questions) plus 3 subjects ({MOCK.otherCount} each). {MOCK_TOTAL} questions in{' '}
            {MOCK.minutes / 60} hours, scored out of 400.
          </p>
        </div>
      </div>
      {folded ? (
        <div className="flex items-center gap-3 rounded-md bg-subtle px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-small text-muted">Your subjects</span>
            <span className="text-body font-semibold break-words">{['english' as const, ...picked].map((s) => SUBJECT_LABEL[s]).join(', ')}</span>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 shrink-0 rounded-md px-3 text-label text-primary hover:bg-surface">
            Change
          </button>
        </div>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-label">
            English + pick {MOCK.others} <span className="text-muted">({picked.length}/{MOCK.others})</span>
          </legend>
          {others.map((s) => (
            <CheckRow key={s} title={SUBJECT_LABEL[s]} checked={picked.includes(s)} onToggle={() => toggle(s)} disabled={!picked.includes(s) && picked.length >= MOCK.others} />
          ))}
          {picked.length === MOCK.others && (
            <button type="button" onClick={() => setEditing(false)} className="min-h-11 self-end rounded-md px-3 text-label text-primary hover:bg-subtle">
              Done
            </button>
          )}
        </fieldset>
      )}
      <NeedsInternet label="The mock needs internet">
        <StartTestButton body={{ subjects: orderSubjects(['english', ...picked]), mock: true }} disabled={!ready} className="w-full">
          Start the 2-hour mock
        </StartTestButton>
      </NeedsInternet>
    </section>
  )
}
