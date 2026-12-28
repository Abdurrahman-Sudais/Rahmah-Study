'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { Passage } from '@/lib/passage-order'
import { cx } from '@/lib/cx'

/**
 * The comprehension or cloze passage above a question. It scrolls on its own so the options stay close,
 * folds away once read, and in a cloze passage the gap being asked about is marked.
 */
export function PassageBox({ passage, gap, defaultOpen = true }: { passage: Passage; gap?: number | null; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const box = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLElement>(null)

  useEffect(() => {
    // Bring the current gap into view inside the box without moving the page.
    const b = box.current
    const m = mark.current
    if (open && b && m) b.scrollTop = Math.max(0, m.offsetTop - b.clientHeight / 3)
  }, [gap, open])

  const paragraphs = passage.text.split(/\n\s*\n/).filter((p) => p.trim())
  return (
    <section className="flex flex-col rounded-md border border-border bg-mint/50" aria-label="Passage">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`passage-${passage.id}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-12 items-center gap-2 px-4 text-left"
      >
        <Icon name="book-open" size={18} className="shrink-0 text-primary" />
        <span className="flex-1 text-label">{open ? passage.title : 'Show the passage'}</span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cx('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div ref={box} id={`passage-${passage.id}`} tabIndex={0} className="relative max-h-[42vh] overflow-y-auto px-4 pb-4 lg:max-h-[50vh]">
          <div className="flex flex-col gap-3 text-body leading-relaxed text-ink">
            {paragraphs.map((p, i) => (
              <p key={i}>
                {p.split(/(\(\d+\)\s*_+)/).map((part, j) => {
                  const n = /^\((\d+)\)/.exec(part)
                  if (!n) return part
                  const here = Number(n[1]) === gap
                  return (
                    <mark
                      key={j}
                      ref={here ? mark : undefined}
                      className={cx('rounded px-1 font-semibold tabular', here ? 'bg-primary text-on-primary' : 'bg-surface text-muted')}
                    >
                      {here && <span className="sr-only">This gap: </span>}
                      {part}
                    </mark>
                  )
                })}
              </p>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
