'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { Icon } from '@/components/ui/Icon'
import { SelectRow } from '@/components/ui/SelectRow'
import { Toggle } from '@/components/ui/Toggle'
import { splitEvenly } from '@/lib/selection'
import { clearTest, loadTest, saveTest, type StoredTest } from '@/lib/test-storage'
import { MIX_SUBJECTS, QUESTION_COUNTS, SUBJECT_LABEL, SUBJECTS, TIME_LIMITS_MIN, type TestSubject } from '@/lib/types'

export function SetupForm({ name, initialSubject }: { name: string; initialSubject: TestSubject }) {
  const router = useRouter()
  const [subject, setSubject] = useState<TestSubject>(initialSubject)
  const [count, setCount] = useState<number>(40)
  const [minutes, setMinutes] = useState<number>(30)
  const [shuffle, setShuffle] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unfinished, setUnfinished] = useState<StoredTest | null>(null)

  useEffect(() => setUnfinished(loadTest()), [])

  async function start() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/test/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, count, minutes, shuffle }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not start the test.')
      saveTest({ token: data.token, subject: data.subject, questions: data.questions, limitS: data.limitS, clientStartedAt: Date.now(), answers: {}, current: 0 })
      router.push('/test')
    } catch (e) {
      setError(navigator.onLine ? (e as Error).message : 'You’re offline. Connect to start a new test — tests you’ve started keep working offline.')
      setBusy(false)
    }
  }

  const per = splitEvenly(count)
  const secsEach = Math.round((minutes * 60) / count)
  const options: { value: TestSubject; title: string; subtitle?: string }[] = [
    { value: 'mix', title: 'All four (UTME mix)', subtitle: 'Biology, Physics, Chemistry, English — split equally' },
    ...SUBJECTS.map((s) => ({ value: s as TestSubject, title: SUBJECT_LABEL[s] })),
  ]

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <h1 className="text-h2">What are we practising today, {name}?</h1>

      {unfinished && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4" role="status">
          <p className="text-body">
            <strong>You have an unfinished {SUBJECT_LABEL[unfinished.subject]} test</strong> ({Object.keys(unfinished.answers).length} of {unfinished.questions.length} answered).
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
        <legend className="mb-3 text-label">Subject</legend>
        <div role="radiogroup" aria-label="Subject" className="flex flex-col gap-3">
          {options.map((o) => (
            <SelectRow key={o.value} title={o.title} subtitle={o.subtitle} selected={subject === o.value} onSelect={() => setSubject(o.value)} />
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

      <div className="flex flex-col gap-1 rounded-md bg-mint p-4" aria-live="polite">
        <p className="text-body font-semibold text-primary">
          {count} questions · {minutes} minutes
        </p>
        <p className="text-small text-ink">
          {subject === 'mix'
            ? `${MIX_SUBJECTS.map((s) => `${per[s]} ${SUBJECT_LABEL[s]}`).join(', ')} · about ${secsEach} seconds per question`
            : `${SUBJECT_LABEL[subject]} · about ${secsEach} seconds per question`}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-border bg-surface p-4 text-body">
          {error}
        </p>
      )}

      <Button variant="primary" size="lg" className="w-full" onClick={start} disabled={busy} aria-busy={busy}>
        {busy ? 'Getting your questions…' : 'Start test'}
      </Button>
    </div>
  )
}
