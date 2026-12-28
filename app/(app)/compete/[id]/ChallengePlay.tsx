'use client'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { OptionTile, type OptionState } from '@/components/ui/OptionTile'
import { CHALLENGE } from '@/lib/compete'
import { playSound, setSoundOn, soundOn } from '@/lib/sounds'
import { CHOICES, type Choice, type PublicQuestion } from '@/lib/types'
import { refreshWaiting } from '@/components/waiting-store'
import { answerQuestion, startChallenge, submitChallenge } from '../actions'
import { MathText } from '@/components/MathText'
import { QuestionImage } from '@/components/test/QuestionImage'

type Result = { picked: Choice; correct: boolean; answer: Choice }

/** Start screen, then one question at a time against a shared clock. Each answer is checked straight away. */
export function ChallengePlay({ id, opponentName, resumed, seconds, decline }: { id: string; opponentName: string; resumed: boolean; seconds: number; decline?: React.ReactNode }) {
  const router = useRouter()
  const [questions, setQuestions] = useState<PublicQuestion[] | null>(null)
  const [left, setLeft] = useState<number>(seconds)
  const [i, setI] = useState(0)
  const [results, setResults] = useState<Record<string, Result>>({})
  const [msg, setMsg] = useState('')
  const [sound, setSound] = useState(true)
  const [pending, start] = useTransition()
  const sent = useRef(false)
  const key = useRef<Record<string, string>>({})
  // Answers still being saved; finishing waits for them so none are lost.
  const saving = useRef<Promise<unknown>[]>([])

  useEffect(() => setSound(soundOn()), [])

  const finish = useCallback(() => {
    if (sent.current) return
    sent.current = true
    start(async () => {
      await Promise.allSettled(saving.current)
      const r = await submitChallenge(id)
      if (!r.ok) {
        sent.current = false
        setMsg(r.message ?? 'Couldn’t send your answers. Try again.')
        return
      }
      refreshWaiting()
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

  function pick(q: PublicQuestion, choice: Choice, last: boolean) {
    if (results[q.id]) return
    const answer = (key.current[q.id] ?? '') as Choice
    const correct = choice === answer
    // Marked straight away on the phone; saved on the server in the background, where the score is worked out.
    setResults((x) => ({ ...x, [q.id]: { picked: choice, correct, answer } }))
    playSound(correct ? 'right' : 'wrong')
    setMsg('')
    saving.current.push(
      answerQuestion(id, q.id, choice).then((r) => {
        if (!r.ok && r.message === 'Time’s up!') finish()
      }, () => undefined),
    )
    setTimeout(() => (last ? finish() : setI((n) => n + 1)), correct ? 650 : 1200)
  }

  if (!questions) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-border bg-surface p-6 text-center">
        <p className="text-h2">⚔️ Ready?</p>
        <p className="text-body text-muted break-words [overflow-wrap:anywhere]">
          {CHALLENGE.questions} questions, {seconds} seconds. You’ll see straight away if each answer is right. The clock starts when you tap Start
          {resumed ? ', and it has been running since you first started' : ''}. {opponentName} gets the same questions.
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
              // Wakes the sound up inside the tap, so phones allow it later.
              playSound('right')
              const r = await startChallenge(id)
              if (!r.ok) return setMsg(r.message)
              key.current = r.key
              // Coming back after a reload: show the answers already given and carry on from the next question.
              const done: Record<string, Result> = {}
              for (const [qid, picked] of Object.entries(r.saved)) done[qid] = { picked: picked as Choice, correct: picked === r.key[qid], answer: r.key[qid] as Choice }
              setResults(done)
              const next = r.questions.findIndex((x) => !done[x.id])
              setI(next === -1 ? r.questions.length - 1 : next)
              setLeft(r.secondsLeft)
              setQuestions(r.questions)
              if (next === -1) finish()
              if (r.secondsLeft === 0) finish()
            })
          }
        >
          {pending ? 'Loading…' : resumed ? 'Carry on' : 'Start'}
        </Button>
        {decline}
      </div>
    )
  }

  // Resuming after a reload: skip questions already answered.
  const q = questions[i]
  const last = i === questions.length - 1
  const res = q ? results[q.id] : undefined
  const pct = (left / seconds) * 100
  const right = Object.values(results).filter((r) => r.correct).length

  const stateOf = (c: Choice): OptionState => {
    if (res) return c === res.answer ? 'correct' : c === res.picked ? 'wrong' : 'default'
    return 'default'
  }

  if (pending || !q) {
    return <p className="rounded-md border border-border bg-surface p-6 text-center text-body">{msg || 'Sending your answers…'}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" aria-label={`Question ${i + 1} of ${questions.length}, ${right} right so far`}>
          {questions.map((x, n) => {
            const r = results[x.id]
            return <span key={x.id} aria-hidden="true" className={`h-2.5 w-6 rounded-full ${r ? (r.correct ? 'bg-primary' : 'bg-wrong') : n === i ? 'bg-ink/40' : 'bg-subtle'}`} />
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSoundOn(!sound)
              setSound(!sound)
            }}
            aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
            aria-pressed={sound}
            className="grid size-11 place-items-center rounded-full text-h3 hover:bg-subtle"
          >
            {sound ? '🔊' : '🔇'}
          </button>
          <span className={left <= 10 ? 'w-12 text-right text-h3 tabular-nums text-wrong' : 'w-12 text-right text-h3 tabular-nums'}>{left}s</span>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
        <div className={left <= 10 ? 'h-full bg-wrong transition-[width] duration-300' : 'h-full bg-primary transition-[width] duration-300'} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-body font-semibold whitespace-pre-line break-words"><MathText text={q.question} /></p>
      <QuestionImage id={q.id} />
      <div className="flex flex-col gap-3">
        {CHOICES.map((c) => (
          <OptionTile key={c} letter={c} text={q.options[c]} state={stateOf(c)} readOnly={Boolean(res)} onSelect={res ? undefined : (l) => pick(q, l, last)} />
        ))}
      </div>
      <p role="status" aria-live="polite" className={res ? (res.correct ? 'text-center text-h3 text-primary' : 'text-center text-h3 text-wrong') : 'text-center text-small text-wrong'}>
        {res ? (res.correct ? 'Correct! 🎉' : `Not quite. It’s ${res.answer}.`) : msg}
      </p>
    </div>
  )
}
