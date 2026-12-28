'use client'
import { BookmarkStar } from '@/components/BookmarkStar'
import { questionItem } from '@/lib/bookmarks'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { Icon } from '@/components/ui/Icon'
import { OptionTile, type OptionState } from '@/components/ui/OptionTile'
import { SourceTag } from '@/components/ui/SourceTag'
import type { CellState } from '@/components/ui/GridCell'
import { QuestionGrid } from './QuestionGrid'
import { useSwipe } from '@/lib/use-swipe'
import { CHOICES, SUBJECT_LABEL, type Choice, type Explanation, type Subject, type TestSubject } from '@/lib/types'
import { PassageBox } from '@/components/test/PassageBox'
import { gapNumber, type Passage } from '@/lib/passage-order'
import { QuestionImage } from '@/components/test/QuestionImage'

export interface ReviewItem {
  id: string
  subject: Subject
  source: string
  question: string
  options: Record<Choice, string>
  answer: Choice
  chosen: Choice | null
  explanation?: Explanation | undefined
  passage?: Passage
}

type Filter = 'all' | 'wrong' | 'skipped'

export function ReviewRunner({ attemptId, label, items, correct, when, backHref }: { attemptId: string; label: string; items: ReviewItem[]; correct: number; when: string; backHref?: string }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [current, setCurrent] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const wrong = items.filter((i) => i.chosen && i.chosen !== i.answer).length
  const skipped = items.filter((i) => !i.chosen).length
  const visible = useMemo(
    () => items.map((it, idx) => ({ it, idx })).filter(({ it }) => filter === 'all' || (filter === 'wrong' ? it.chosen && it.chosen !== it.answer : !it.chosen)),
    [items, filter],
  )
  const pos = Math.max(0, visible.findIndex((v) => v.idx === current))

  const goTo = useCallback((i: number) => {
    setCurrent(i)
    requestAnimationFrame(() => headingRef.current?.focus())
  }, [])
  const step = useCallback(
    (d: number) => {
      const next = visible[pos + d]
      if (next) goTo(next.idx)
    },
    [visible, pos, goTo],
  )

  const swipeRef = useSwipe<HTMLDivElement>(
    () => step(1),
    () => step(-1),
  )

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toUpperCase()
      if (k === 'N' || e.key === 'ArrowRight') step(1)
      else if (k === 'P' || e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  const jump = useCallback(
    (i: number) => {
      setFilter('all')
      goTo(i)
    },
    [goTo],
  )
  const item = items[current]
  const states = useMemo<CellState[]>(() => items.map((it) => (!it.chosen ? 'unanswered' : it.chosen === it.answer ? 'correct' : 'wrong')), [items])
  const tileState = (c: Choice): OptionState => (c === item.answer ? 'correct' : c === item.chosen ? 'wrong' : 'default')

  function pickFilter(f: Filter) {
    setFilter(f)
    const first = items.findIndex((it) => f === 'all' || (f === 'wrong' ? it.chosen && it.chosen !== it.answer : !it.chosen))
    if (first >= 0) setCurrent(first)
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 lg:px-10">
          <Link href={backHref ?? `/results/${attemptId}`} aria-label="Back to results" className="grid size-11 place-items-center rounded-md hover:bg-subtle">
            <Icon name="chevron-left" size={24} />
          </Link>
          <div className="flex flex-1 flex-col">
            <h1 className="text-h3">Review answers</h1>
            <span className="text-caption text-muted">
              {label} · {when}
            </span>
          </div>
          <span className="rounded-full bg-mint px-3 py-1 text-label text-primary tabular">
            {correct}/{items.length}
          </span>
        </div>
      </header>

      <main id="main" className="animate-fade mx-auto grid max-w-[1440px] gap-4 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10 lg:px-10 lg:py-10">
        <div ref={swipeRef} className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
          <div role="radiogroup" aria-label="Show" className="flex gap-2">
            <ChoiceChip label={`All ${items.length}`} selected={filter === 'all'} onSelect={() => pickFilter('all')} />
            <ChoiceChip label={`Wrong ${wrong}`} selected={filter === 'wrong'} onSelect={() => pickFilter('wrong')} />
            <ChoiceChip label={`Skipped ${skipped}`} selected={filter === 'skipped'} onSelect={() => pickFilter('skipped')} />
          </div>

          {visible.length === 0 ? (
            <p className="rounded-md border border-border bg-surface p-5 text-body">{filter === 'wrong' ? 'No wrong answers here. 🌹' : 'You answered every question.'}</p>
          ) : (
            <>
              {item.passage && <PassageBox key={item.passage.id} passage={item.passage} gap={gapNumber(item.question)} />}
              <article key={item.id} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 animate-slide-in lg:p-8" aria-labelledby="rq-heading">
                <div className="flex items-center justify-between gap-2">
                  <SourceTag source={item.source} />
                  <div className="flex items-center gap-1">
                    <h2 id="rq-heading" ref={headingRef} tabIndex={-1} className="text-label text-muted outline-none">
                      Question {current + 1} of {items.length}
                    </h2>
                    <BookmarkStar item={questionItem(item.id)} />
                  </div>
                </div>
                <p className="whitespace-pre-line text-body-lg lg:text-h3 lg:font-normal">{item.question}</p>
                <QuestionImage id={item.id} />
              </article>
              <div key={`o-${item.id}`} className="flex flex-col gap-3 animate-slide-in [animation-delay:50ms]" aria-label="Options">
                {CHOICES.map((c) => (
                  <OptionTile key={c} letter={c} text={item.options[c]} state={tileState(c)} readOnly />
                ))}
              </div>
              <Feedback item={item} />
              <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={() => step(-1)} disabled={pos === 0}>
                  ← Previous
                </Button>
                <Button variant="primary" className="flex-1" onClick={() => step(1)} disabled={pos >= visible.length - 1}>
                  Next →
                </Button>
              </div>
              <p className="text-center text-caption text-muted lg:hidden">Swipe left or right to move between questions</p>
            </>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <QuestionGrid
            states={states}
            current={current}
            onJump={jump}
            title="Answer sheet"
            summary={`${correct} right · ${wrong} wrong · ${skipped} skipped`}
            legend={[
              { state: 'correct', label: 'Correct' },
              { state: 'wrong', label: 'Wrong' },
              { state: 'unanswered', label: 'Skipped' },
            ]}
          />
        </aside>
      </main>
    </div>
  )
}

function Feedback({ item }: { item: ReviewItem }) {
  const right = item.chosen === item.answer
  const ex = item.explanation
  const others = CHOICES.filter((c) => c !== item.answer && c !== item.chosen && ex?.[c])
  return (
    <section key={item.id} className="flex flex-col gap-3 animate-rise" aria-label="Explanation">
      {right ? (
        <p className="flex items-center gap-3 rounded-md bg-mint px-4 py-3 text-body font-semibold text-primary" role="status">
          <Icon name="check" size={20} /> You got this one right.
        </p>
      ) : (
        <div className={`flex items-center gap-3 rounded-md px-4 py-3 ${item.chosen ? 'bg-wrong-tint' : 'bg-subtle'}`} role="status">
          <Icon name="x" size={20} className={item.chosen ? 'text-wrong' : 'text-muted'} />
          <p className="text-body font-semibold">
            {item.chosen ? `You chose ${item.chosen}. The answer is ${item.answer}.` : `You skipped this. The answer is ${item.answer}.`}
          </p>
        </div>
      )}
      {ex && (
        <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 lg:p-6">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-label text-primary">Why {item.answer} is correct</h3>
            <Why text={ex.why} worked={item.subject === 'mathematics' || item.subject === 'physics'} />
          </div>
          {item.chosen && !right && ex[item.chosen] && (
            <div className="flex flex-col gap-1.5 rounded-md bg-wrong-tint p-4">
              <h3 className="text-label text-wrong">Why {item.chosen} is wrong</h3>
              <p className="text-body leading-relaxed">{ex[item.chosen]}</p>
            </div>
          )}
          {others.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <h3 className="text-label text-muted">The other options</h3>
              <ul className="flex flex-col gap-2">
                {others.map((c) => (
                  <li key={c} className="flex gap-3 text-body">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-subtle text-caption font-semibold">{c}</span>
                    <span className="leading-relaxed text-muted">{ex[c]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
/** Maths and physics working shows as numbered steps (one per line, or one per sentence); everything else as a paragraph. */
export function whySteps(text: string, worked: boolean): string[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length > 1) return lines
  if (!worked) return [text]
  // Split after a full stop followed by a capital, a digit or a bracket; keeps decimals like 0.5 together.
  return text.split(/(?<=[.!?])\s+(?=[A-Z0-9(√∴])/).map((l) => l.trim()).filter(Boolean)
}

function Why({ text, worked }: { text: string; worked: boolean }) {
  const steps = whySteps(text, worked)
  if (steps.length < 2) return <p className="text-body leading-relaxed">{text}</p>
  return (
    <ol className="flex flex-col gap-2">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 text-body leading-relaxed">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-caption font-semibold text-primary" aria-hidden="true">
            {i + 1}
          </span>
          <span className="min-w-0">{s}</span>
        </li>
      ))}
    </ol>
  )
}
