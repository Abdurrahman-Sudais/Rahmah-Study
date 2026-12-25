'use client'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { OptionTile } from '@/components/ui/OptionTile'
import { CHALLENGE } from '@/lib/compete'
import { CHOICES, type Choice, type PublicQuestion } from '@/lib/types'
import { startChallenge, submitChallenge } from '../actions'

/** Start screen, then one question at a time against a shared clock. The server keeps the real time. */
export function ChallengePlay({ id, opponentName, resumed }: { id: string; opponentName: string; resumed: boolean }) {
  const router = useRouter()
  const [questions, setQuestions] = useState<PublicQuestion[] | null>(null)
  const [left, setLeft] = useState<number>(CHALLENGE.seconds)
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<Record<string, Choice>>({})
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  const sent = useRef(false)
  const answersRef = useRef(answers)
  answersRef.current = answers

  const finish = useCallback(() => {
    if (sent.current) return
    sent.current = true
    start(async () => {
      const r = await submitChallenge(id, answersRef.current)
      if (!r.ok) {
        sent.current = false
        setMsg(r.message ?? 'Couldn’t send your answers. Try again.')
        return
      }
      router.refresh()
    })
  }, [id, router])

  useEffect(() => {
    if (!questions) return
    const deadline = Date.now() + left * 1000
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        clearInterval(t)
        finish()
      }
    }, 250)
    return () => clearInterval(t)
    // The deadline is fixed once the questions arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions])

  if (!questions) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-border bg-surface p-6 text-center">
        <p className="text-h2">⚔️ Ready?</p>
        <p className="text-body text-muted">
          {CHALLENGE.questions} questions, {CHALLENGE.seconds} seconds. The clock starts when you tap Start{resumed ? ', and it has already been running since you first started' : ''}. {opponentName} gets the same questions.
        </p>
        {msg && (
          <p role="alert" className="text-small text-wrong">
            {msg}
          </p>
        )}
        <Button
          variant="primary"
          size="lg"
          disabled={pending}
          aria-busy={pending}
          onClick={() =>
            start(async () => {
              const r = await startChallenge(id)
              if (!r.ok) return setMsg(r.message)
              setLeft(r.secondsLeft)
              setQuestions(r.questions)
              if (r.secondsLeft === 0) finish()
            })
          }
        >
          {pending ? 'Loading…' : resumed ? 'Carry on' : 'Start'}
        </Button>
      </div>
    )
  }

  const q = questions[i]
  const last = i === questions.length - 1
  const picked = q ? answers[q.id] : undefined
  const pct = (left / CHALLENGE.seconds) * 100

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-label text-muted">
          Question {i + 1} of {questions.length}
        </span>
        <span className={left <= 10 ? 'text-h3 tabular-nums text-wrong' : 'text-h3 tabular-nums'} aria-live="off">
          {left}s
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
        <div className={left <= 10 ? 'h-full bg-wrong transition-[width] duration-300' : 'h-full bg-primary transition-[width] duration-300'} style={{ width: `${pct}%` }} />
      </div>
      {q && (
        <>
          <p className="text-body font-semibold whitespace-pre-line">{q.question}</p>
          <div className="flex flex-col gap-3">
            {CHOICES.map((c) => (
              <OptionTile key={c} letter={c} text={q.options[c]} state={picked === c ? 'selected' : 'default'} onSelect={(l) => setAnswers((a) => ({ ...a, [q.id]: l }))} />
            ))}
          </div>
        </>
      )}
      {msg && (
        <p role="alert" className="text-small text-wrong">
          {msg}
        </p>
      )}
      <Button variant="primary" size="lg" disabled={pending || (!picked && !last)} aria-busy={pending} onClick={() => (last ? finish() : setI(i + 1))}>
        {pending ? 'Sending…' : last ? 'Finish' : 'Next'}
      </Button>
    </div>
  )
}
