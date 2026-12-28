'use client'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { CountdownTimer } from '@/components/ui/CountdownTimer'
import { Icon } from '@/components/ui/Icon'
import { Wordmark } from '@/components/ui/Logo'
import { OptionTile } from '@/components/ui/OptionTile'
import { SourceTag } from '@/components/ui/SourceTag'
import type { CellState } from '@/components/ui/GridCell'
import { QuestionGrid } from './QuestionGrid'
import { clearTest, loadTest, saveTest, secondsLeft as calcLeft, storedTestLabel, type StoredTest } from '@/lib/test-storage'
import { CHOICES, orderSubjects, SUBJECT_LABEL, type Choice } from '@/lib/types'
import { loadBank, markOffline, newLocalId, saveResult, syncResults } from '@/lib/offline'
import { useSwipe } from '@/lib/use-swipe'
import { QuestionImage } from '@/components/test/QuestionImage'
import { Calculator, type CalculatorHandle } from './Calculator'
import { cx } from '@/lib/cx'
import { MOCK_TOTAL } from '@/lib/mock'
import { PassageBox } from '@/components/test/PassageBox'
import { gapNumber } from '@/lib/passage-order'
import { MathText } from '@/components/MathText'
import type { Subject } from '@/lib/types'

type Phase = 'loading' | 'running' | 'submitting' | 'offline' | 'error'

export function TestRunner({ name }: { name: string }) {
  const router = useRouter()
  const [test, setTest] = useState<StoredTest | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const timeUpRef = useRef(false)
  const [announce, setAnnounce] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const submittingRef = useRef(false)
  const leaveRef = useRef<HTMLDialogElement>(null)
  const leavingRef = useRef(false)
  const [reachable, setReachable] = useState(false) // online, but the server didn't answer
  const testRef = useRef<StoredTest | null>(null)
  testRef.current = test
  const calcRef = useRef<CalculatorHandle>(null)
  // Where she was in each subject, so a tab takes her back there (as on the JAMB CBT).
  const lastInSection = useRef(new Map<Subject, number>())

  const update = useCallback((fn: (t: StoredTest) => StoredTest) => {
    setTest((prev) => (prev ? fn(prev) : prev))
  }, [])
  // Kept on the phone after every change, once the screen has updated, so a tap never waits for storage.
  useEffect(() => {
    if (test) saveTest(test)
  }, [test])

  const submit = useCallback(async () => {
    const t = testRef.current
    if (!t || submittingRef.current) return
    submittingRef.current = true
    dialogRef.current?.close()
    leaveRef.current?.close()
    setPhase('submitting')
    if (t.offline) {
      // Taken offline: mark it on the phone now, queue it for the server, show the result straight away.
      const bank = await loadBank()
      const ids = t.questions.map((q) => q.id)
      const score = bank ? markOffline(bank, ids, t.answers) : null
      if (!score || score.total === 0) {
        submittingRef.current = false
        setErrorMsg('The questions saved on this phone are missing, so this test can’t be marked yet. Connect to the internet and open Practise, then submit again.')
        setPhase('error')
        return
      }
      const localId = t.localId ?? newLocalId()
      saveResult({
        localId,
        subject: t.subject,
        subjects: t.subjects?.length ? t.subjects : orderSubjects(t.questions.map((q) => q.subject)),
        ids,
        answers: t.answers,
        durationS: Math.min(t.limitS, Math.max(0, Math.round((Date.now() - t.clientStartedAt) / 1000))),
        limitS: t.limitS,
        startedAt: t.clientStartedAt,
        createdAt: Date.now(),
        total: score.total,
        correct: score.correct,
        bySubject: score.bySubject,
        name,
      })
      clearTest()
      syncResults() // saves it right away if the connection is back
      router.replace(`/offline-result?id=${localId}`)
      return
    }
    try {
      // Never leave her staring at "Marking…": give up after 30 seconds and keep the test on the phone.
      const res = await fetch('/api/test/submit', {
        signal: AbortSignal.timeout(30_000),
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: t.token, answers: t.answers, durationS: Math.round((Date.now() - t.clientStartedAt) / 1000) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 401) throw Object.assign(new Error('Your session expired. Sign in again — your answers are saved on this device.'), { keep: true })
        throw new Error(data.error ?? 'Something went wrong while submitting.')
      }
      clearTest()
      router.replace(`/results/${data.attemptId}`)
    } catch (e) {
      submittingRef.current = false
      const timedOut = e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'AbortError')
      if (!navigator.onLine || e instanceof TypeError || timedOut) {
        setReachable(navigator.onLine)
        // Network dropped: keep everything on the device and retry when the connection returns.
        const queued = { ...t, pendingSubmit: true }
        saveTest(queued)
        setTest(queued)
        setPhase('offline')
      } else {
        setErrorMsg((e as Error).message)
        setPhase('error')
      }
    }
  }, [router])

  // Load from localStorage (survives refresh / dropped connection).
  useEffect(() => {
    const t = loadTest()
    if (!t) {
      router.replace('/practice')
      return
    }
    testRef.current = t
    setTest(t)
    setPhase('running')
    if (t.pendingSubmit || calcLeft(t) === 0) queueMicrotask(submit)
  }, [router, submit])

  const timeUp = useCallback(() => {
    timeUpRef.current = true
    setAnnounce('Time is up. Submitting your answers.')
    submit()
  }, [submit])

  // The phone's back button asks first instead of quietly leaving the test. A same-URL history entry sits on top
  // while the test runs; pressing back pops it, and we put it back and ask.
  const loaded = test !== null
  useEffect(() => {
    if (!loaded) return
    if (!window.history.state?.testGuard) window.history.pushState({ testGuard: true }, '')
    const onPop = () => {
      if (leavingRef.current || submittingRef.current) return
      window.history.pushState({ testGuard: true }, '')
      // Back while a diagram is open full screen, or the calculator is open, just closes it.
      const zoom = document.querySelector<HTMLDialogElement>('dialog[data-zoom][open], dialog[data-calc][open]')
      if (zoom) return zoom.close()
      dialogRef.current?.close()
      if (!leaveRef.current?.open) leaveRef.current?.showModal()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [loaded])

  const leave = useCallback(() => {
    leavingRef.current = true
    leaveRef.current?.close()
    router.replace('/practice')
  }, [router])

  // Retry a queued submission as soon as she's back online.
  useEffect(() => {
    const retry = () => testRef.current?.pendingSubmit && submit()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [submit])

  const goTo = useCallback(
    (i: number) => {
      update((t) => ({ ...t, current: Math.max(0, Math.min(t.questions.length - 1, i)) }))
      requestAnimationFrame(() => headingRef.current?.focus())
    },
    [update],
  )
  const choose = useCallback(
    (c: Choice) => update((t) => ({ ...t, answers: { ...t.answers, [t.questions[t.current].id]: c } })),
    [update],
  )
  const swipeRef = useSwipe<HTMLDivElement>(
    () => goTo((testRef.current?.current ?? 0) + 1),
    () => goTo((testRef.current?.current ?? 0) - 1),
  )
  const openSubmit = useCallback(() => dialogRef.current?.showModal(), [])

  // Keyboard shortcuts: A–D choose, N/P next/previous, S submit.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase !== 'running' || e.metaKey || e.ctrlKey || e.altKey || dialogRef.current?.open || document.querySelector('dialog[data-calc][open]')) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable="true"]')) return
      const k = e.key.toUpperCase()
      if ((CHOICES as readonly string[]).includes(k)) {
        e.preventDefault()
        choose(k as Choice)
      } else if (k === 'N' || e.key === 'ArrowRight') {
        e.preventDefault()
        goTo((testRef.current?.current ?? 0) + 1)
      } else if (k === 'P' || e.key === 'ArrowLeft') {
        e.preventDefault()
        goTo((testRef.current?.current ?? 0) - 1)
      } else if (k === 'S') {
        e.preventDefault()
        openSubmit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, choose, goTo, openSubmit])

  // A mock comes as one block per subject (English first): shown as subject tabs, each numbered from 1.
  const sections = useMemo(() => (test ? sectionsOf(test.questions.map((q) => q.subject)) : null), [test?.questions])
  useEffect(() => {
    if (test && sections) lastInSection.current.set(test.questions[test.current].subject, test.current)
  }, [test, sections])

  const states = useMemo<CellState[]>(
    () => test?.questions.map((q, i) => (i === test.current ? 'current' : test.answers[q.id] ? 'answered' : 'unanswered')) ?? [],
    [test],
  )

  if (!test || phase === 'loading') {
    return (
      <main id="main" className="grid min-h-dvh place-items-center p-6 text-muted">
        Loading your test…
      </main>
    )
  }

  const q = test.questions[test.current]
  const total = test.questions.length
  const answered = Object.keys(test.answers).length
  const blank = total - answered
  const chosen = test.answers[q.id]
  const isLast = test.current === total - 1
  const section = sections?.find((x) => test.current >= x.start && test.current < x.end) ?? null
  const done = (from: number, to: number) => test.questions.slice(from, to).filter((x) => test.answers[x.id]).length

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-10">
          <div className="hidden lg:block">
            <Wordmark />
          </div>
          <div className="flex min-w-0 flex-col lg:items-center">
            <span className="truncate text-body font-semibold">{storedTestLabel(test)}</span>
            <span className="truncate text-caption text-muted">{sections && total === MOCK_TOTAL ? 'JAMB mock' : test.subject === 'mix' ? `${SUBJECT_LABEL[q.subject]} section` : 'Timed practice'}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => calcRef.current?.toggle()}
              aria-label="Calculator"
              title="Calculator"
              className="grid size-11 shrink-0 place-items-center rounded-md border border-border text-ink hover:bg-subtle"
            >
              <Icon name="calculator" size={20} />
            </button>
            <Clock clientStartedAt={test.clientStartedAt} limitS={test.limitS} running={phase === 'running'} onTimeUp={timeUp} onAnnounce={setAnnounce} />
            <Button variant="primary" onClick={openSubmit} aria-keyshortcuts="S">
              Submit
            </Button>
          </div>
        </div>
        <div
          className="h-1 bg-subtle"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answered}
        >
          <div className="h-full bg-primary transition-[width]" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
        {sections && (
          <nav aria-label="Subjects" className="mx-auto max-w-[1440px] overflow-x-auto px-4 lg:px-10">
            <ul className="flex gap-1">
              {sections.map((x) => {
                const on = x === section
                return (
                  <li key={x.subject} className="shrink-0">
                    <button
                      type="button"
                      aria-current={on ? 'true' : undefined}
                      onClick={() => goTo(lastInSection.current.get(x.subject) ?? x.start)}
                      className={cx(
                        'flex min-h-11 flex-col items-start justify-center border-b-[3px] px-3 py-1 text-left',
                        on ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink',
                      )}
                    >
                      <span className="text-label font-semibold">{SUBJECT_LABEL[x.subject]}</span>
                      <span className="text-caption tabular">
                        {done(x.start, x.end)}/{x.end - x.start}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}
      </header>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {phase === 'offline' && (
        <div role="status" className="mx-auto mt-4 flex max-w-[1440px] items-start gap-3 px-4 lg:px-10">
          <div className="flex w-full items-start gap-3 rounded-md border border-border bg-surface p-4">
            <Icon name="wifi_off" size={22} className="mt-0.5 shrink-0 text-muted" />
            <div className="flex flex-1 flex-col gap-2">
              <p className="text-body">
                {reachable ? (
                  <>
                    <strong>Couldn’t reach Prep Room, {name}.</strong> Your answers are safe on this phone. Tap below to try again.
                  </>
                ) : (
                  <>
                    <strong>You’re offline, {name}.</strong> Your answers are safe on this phone and will be submitted as soon as you’re back online.
                  </>
                )}
              </p>
              <Button variant="secondary" className="self-start" onClick={submit}>
                Try again now
              </Button>
            </div>
          </div>
        </div>
      )}
      {phase === 'error' && (
        <div role="alert" className="mx-auto mt-4 max-w-[1440px] px-4 lg:px-10">
          <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
            <p className="text-body">{errorMsg}</p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => { setPhase('running'); submit() }}>
                Try again
              </Button>
              <Link href="/login?next=/test" className="self-center text-label text-primary underline">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      )}

      <main id="main" className="mx-auto grid max-w-[1440px] gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10 lg:px-10 lg:py-10">
        <div ref={swipeRef} className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
          {q.passage && <PassageBox key={q.passage.id} passage={q.passage} gap={gapNumber(q.question)} />}
          <article key={q.id} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 animate-slide-in lg:p-8" aria-labelledby="q-heading">
            <div className="flex items-center justify-between gap-2">
              <SourceTag source={q.source} />
              <h2 id="q-heading" ref={headingRef} tabIndex={-1} className="text-label text-muted outline-none">
                {section ? `${SUBJECT_LABEL[section.subject]}: question ${test.current - section.start + 1} of ${section.end - section.start}` : `Question ${test.current + 1} of ${total}`}
              </h2>
            </div>
            <p className="whitespace-pre-line text-body-lg text-ink lg:text-h3 lg:font-normal"><MathText text={q.question} /></p>
            <QuestionImage id={q.id} />
          </article>

          <div key={`o-${q.id}`} role="group" aria-label={`Options for question ${test.current + 1}`} className="flex flex-col gap-3 animate-slide-in [animation-delay:50ms]">
            {CHOICES.map((c) => (
              <OptionTile key={c} letter={c} text={q.options[c]} state={chosen === c ? 'selected' : 'default'} onSelect={choose} />
            ))}
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => goTo(test.current - 1)} disabled={test.current === 0} aria-keyshortcuts="P">
              ← Previous
            </Button>
            {isLast ? (
              <Button variant="primary" className="flex-1" onClick={openSubmit}>
                Finish & submit
              </Button>
            ) : (
              <Button variant="primary" className="flex-1" onClick={() => goTo(test.current + 1)} aria-keyshortcuts="N">
                Next →
              </Button>
            )}
          </div>
          <p className="text-center text-caption text-muted lg:hidden">Swipe left or right to move between questions</p>
          <p className="hidden text-small text-muted lg:block">
            Shortcuts: <Kbd>A</Kbd>–<Kbd>D</Kbd> choose · <Kbd>N</Kbd> next · <Kbd>P</Kbd> previous · <Kbd>S</Kbd> submit
          </p>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <QuestionGrid
            states={section ? states.slice(section.start, section.end) : states}
            current={section ? test.current - section.start : test.current}
            onJump={section ? (i) => goTo(section.start + i) : goTo}
            title={section ? `${SUBJECT_LABEL[section.subject]} questions` : 'All questions'}
            summary={section ? `${done(section.start, section.end)} answered · ${section.end - section.start - done(section.start, section.end)} left` : `${answered} answered · ${blank} left`}
            legend={[
              { state: 'answered', label: 'Answered' },
              { state: 'unanswered', label: 'Not answered' },
              { state: 'current', label: 'Current' },
            ]}
          />
          <Button variant="primary" size="lg" className="hidden w-full lg:flex" onClick={openSubmit}>
            Submit test
          </Button>
        </aside>
      </main>

      <dialog
        ref={dialogRef}
        aria-labelledby="submit-title"
        aria-describedby="submit-desc"
        className="m-auto w-[calc(100%-32px)] max-w-[420px] rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="submit-title" className="text-h2">
            Submit your test, {name}?
          </h2>
          <p id="submit-desc" className="text-body text-muted">
            You’ve answered {answered} of {total}.{' '}
            {blank > 0 ? `${blank} ${blank === 1 ? 'question is' : 'questions are'} still blank — you can go back and check ${blank === 1 ? 'it' : 'them'}.` : 'Every question has an answer. Nicely done.'}
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" className="sm:flex-1" onClick={() => dialogRef.current?.close()} autoFocus>
              Keep going
            </Button>
            <Button variant="primary" size="lg" className="sm:flex-1" onClick={submit}>
              Submit now
            </Button>
          </div>
        </div>
      </dialog>

      <dialog
        ref={leaveRef}
        aria-labelledby="leave-title"
        aria-describedby="leave-desc"
        className="m-auto w-[calc(100%-32px)] max-w-[420px] rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="leave-title" className="text-h2">
            Leave this test, {name}?
          </h2>
          <p id="leave-desc" className="text-body text-muted">
            You’ve answered {answered} of {total}. Your answers stay saved on this phone and the clock keeps running, so you can
            come back to it from Practise. Or submit it now to see your score.
          </p>
          <div className="flex flex-col gap-3">
            <Button variant="primary" size="lg" onClick={() => leaveRef.current?.close()} autoFocus>
              Keep going
            </Button>
            <Button variant="secondary" size="lg" onClick={submit}>
              Submit now
            </Button>
            <Button variant="danger" size="lg" onClick={leave}>
              Leave test
            </Button>
          </div>
        </div>
      </dialog>

      <Calculator ref={calcRef} />

      {phase === 'submitting' && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-bg/80 p-6" role="status" aria-live="assertive">
          <p className="rounded-md border border-border bg-surface px-6 py-4 text-body">{timeUpRef.current ? 'Time’s up. Marking your answers…' : 'Marking your answers…'}</p>
        </div>
      )}
    </div>
  )
}

/** The countdown. It redraws itself every second; the rest of the test only redraws when an answer changes. */
const Clock = memo(function Clock({
  clientStartedAt,
  limitS,
  running,
  onTimeUp,
  onAnnounce,
}: {
  clientStartedAt: number
  limitS: number
  running: boolean
  onTimeUp: () => void
  onAnnounce: (s: string) => void
}) {
  const [left, setLeft] = useState(() => calcLeft({ clientStartedAt, limitS }))
  useEffect(() => {
    if (!running) return
    let lastMinute = -1
    const tick = () => {
      const s = calcLeft({ clientStartedAt, limitS })
      setLeft(s)
      if (s === 0) {
        clearInterval(id)
        onTimeUp()
      } else if (s % 60 === 0 && s / 60 !== lastMinute) {
        const m = (lastMinute = s / 60)
        if (m === 5 || m <= 10 || m % 5 === 0) onAnnounce(`${m} minutes left.`)
      }
    }
    const id = setInterval(tick, 1000)
    tick()
    return () => clearInterval(id)
  }, [running, clientStartedAt, limitS, onTimeUp, onAnnounce])
  return <CountdownTimer secondsLeft={left} />
})

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-[4px] border border-border bg-subtle px-1.5 py-0.5 font-sans text-caption text-ink">{children}</kbd>
}

/** Subject blocks, if every subject's questions sit together and there are two or more subjects; otherwise null. */
function sectionsOf(subjects: Subject[]): { subject: Subject; start: number; end: number }[] | null {
  const out: { subject: Subject; start: number; end: number }[] = []
  subjects.forEach((s, i) => {
    if (out.at(-1)?.subject === s) out.at(-1)!.end = i + 1
    else out.push({ subject: s, start: i, end: i + 1 })
  })
  return out.length > 1 && new Set(subjects).size === out.length ? out : null
}
