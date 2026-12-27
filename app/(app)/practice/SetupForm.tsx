'use client'
import { CORE_SUBJECTS } from '@/lib/types'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { CheckRow } from '@/components/ui/CheckRow'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { Icon } from '@/components/ui/Icon'
import { Toggle } from '@/components/ui/Toggle'
import { cx } from '@/lib/cx'
import { splitEvenly } from '@/lib/selection'
import { clearTest, loadTest, saveTest, storedTestLabel, type StoredTest } from '@/lib/test-storage'
import { buildOfflineTest, loadBank, newLocalId, refreshBank } from '@/lib/offline'
import { orderSubjects, QUESTION_COUNTS, SUBJECT_LABEL, SUBJECTS, subjectsLabel, TIME_LIMITS_MIN, type Subject } from '@/lib/types'

const same = (a: readonly Subject[], b: readonly Subject[]) => a.length === b.length && a.every((s) => b.includes(s))

export function SetupForm({ name, initialSubjects, utme, counts }: { name: string; initialSubjects: Subject[]; utme: Subject[]; counts: Record<Subject, number> }) {
  const router = useRouter()
  const available = SUBJECTS.filter((s) => counts[s] > 0)
  const [subjects, setSubjects] = useState<Subject[]>(orderSubjects(initialSubjects.filter((s) => counts[s] > 0)))
  const [count, setCount] = useState<number>(40)
  const [minutes, setMinutes] = useState<number>(30)
  const [shuffle, setShuffle] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unfinished, setUnfinished] = useState<StoredTest | null>(null)

  useEffect(() => {
    setUnfinished(loadTest())
    refreshBank() // keep the offline copy of the questions fresh while online
  }, [])

  const toggle = (s: Subject) => setSubjects((cur) => orderSubjects(cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))
  const utmeReady = utme.length > 1 && utme.every((s) => counts[s] > 0)
  const presets: { label: string; pick: Subject[] }[] = [
    ...(utmeReady ? [{ label: utme.length === 4 ? 'UTME four' : 'My subjects', pick: utme }] : []),
    ...(available.length > 1 ? [{ label: 'All', pick: available }] : []),
  ]

  /** No internet: build the test from the bank saved on this phone. Returns false if there's no bank yet. */
  async function startOffline() {
    const bank = await loadBank()
    const built = bank && buildOfflineTest(bank, { subjects, count, shuffle })
    if (!built) {
      setError('You’re offline, and this phone hasn’t saved the questions yet. Connect to the internet once and open Practise, then you can practise offline.')
      setBusy(false)
      return
    }
    saveTest({ token: '', offline: true, localId: newLocalId(), ...built, limitS: minutes * 60, clientStartedAt: Date.now(), answers: {}, current: 0 })
    router.push('/test')
  }

  async function start() {
    if (subjects.length === 0) return
    setBusy(true)
    setError(null)
    if (!navigator.onLine) return startOffline()
    try {
      const res = await fetch('/api/test/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects, count, minutes, shuffle }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not start the test.')
      saveTest({ token: data.token, subject: data.subject, subjects: data.subjects, questions: data.questions, limitS: data.limitS, clientStartedAt: Date.now(), answers: {}, current: 0 })
      router.push('/test')
    } catch (e) {
      // Network failure (a TypeError from fetch, or the browser says offline): fall back to the saved bank.
      if (e instanceof TypeError || !navigator.onLine) return startOffline()
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const per = splitEvenly(count, subjects)
  const secsEach = Math.round((minutes * 60) / count)

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <h1 className="text-h2">What are we practising today, {name}?</h1>

      {unfinished && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4" role="status">
          <p className="text-body">
            <strong>You have an unfinished {storedTestLabel(unfinished)} test</strong> ({Object.keys(unfinished.answers).length} of {unfinished.questions.length} answered).
          </p>
          <div className="flex gap-3">
            <Button variant="primary" onClick={() => router.push('/test')} className="flex-1">
              Continue it
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                clearTest()
                setUnfinished(null)
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Subjects</legend>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-label" aria-hidden="true">
              Subjects
            </span>
            <span className="text-small text-muted">Tick one or more. Questions are shared equally between them.</span>
          </div>
          {presets.length > 0 && (
            <div className="flex gap-2" aria-label="Quick picks">
              {presets.map((p) => {
                const on = same(subjects, p.pick)
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSubjects(on ? [] : p.pick)}
                    className={cx(
                      'h-11 rounded-full px-4 text-label transition active:scale-[0.97]',
                      on ? 'border-2 border-primary bg-mint text-primary' : 'border border-border bg-surface text-ink hover:border-border-strong',
                    )}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {SUBJECTS.filter((s) => counts[s] > 0 || (CORE_SUBJECTS as readonly string[]).includes(s)).map((s) => (
            <CheckRow
              key={s}
              title={SUBJECT_LABEL[s]}
              subtitle={counts[s] > 0 ? `${counts[s]} questions` : 'Coming soon'}
              checked={subjects.includes(s)}
              disabled={counts[s] === 0}
              onToggle={() => toggle(s)}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <h2 id="count-label" className="text-label">Number of questions</h2>
        <div role="radiogroup" aria-labelledby="count-label" className="flex gap-2">
          {QUESTION_COUNTS.map((c) => (
            <ChoiceChip key={c} label={String(c)} name={`${c} questions`} selected={count === c} onSelect={() => setCount(c)} />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 id="time-label" className="text-label">Time</h2>
        <div role="radiogroup" aria-labelledby="time-label" className="flex gap-2">
          {TIME_LIMITS_MIN.map((m) => (
            <ChoiceChip key={m} label={`${m} min`} name={`${m} minutes`} selected={minutes === m} onSelect={() => setMinutes(m)} />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-primary" aria-hidden="true">
          <Icon name="shuffle" size={20} />
        </span>
        <label htmlFor="shuffle" className="flex flex-1 flex-col gap-1">
          <span className="text-body font-semibold">Shuffle questions</span>
          <span className="text-small text-muted">{shuffle ? 'Mixed order every attempt' : 'Grouped by subject, in order'}</span>
        </label>
        <Toggle id="shuffle" checked={shuffle} onChange={setShuffle} label="Shuffle questions" />
      </div>

      <div className={cx('flex flex-col gap-1 rounded-md p-4', subjects.length ? 'bg-mint' : 'border border-dashed border-border-strong bg-surface')} aria-live="polite">
        {subjects.length === 0 ? (
          <p className="text-body font-semibold text-ink">Tick at least one subject to start.</p>
        ) : (
          <>
            <p className="text-body font-semibold text-primary">
              {subjectsLabel(subjects)} · {count} questions · {minutes} minutes
            </p>
            <p className="text-small text-ink">
              {subjects.length > 1 ? `${subjects.map((s) => `${per[s]} ${SUBJECT_LABEL[s]}`).join(', ')} · ` : ''}about {secsEach} seconds per question
            </p>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-border bg-surface p-4 text-body">
          {error}
        </p>
      )}

      <Button variant="primary" size="lg" className="w-full" onClick={start} disabled={busy || subjects.length === 0} aria-busy={busy}>
        {busy ? 'Getting your questions…' : 'Start test'}
      </Button>
    </div>
  )
}
