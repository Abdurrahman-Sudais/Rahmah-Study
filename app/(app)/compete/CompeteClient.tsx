'use client'
import { useRef, useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { useOffline } from '@/components/Offline'
import { CHALLENGE } from '@/lib/compete'
import { SUBJECT_LABEL, SUBJECTS, type TestSubject } from '@/lib/types'
import { createChallenge, declineChallenge } from './actions'

const CHOICES: TestSubject[] = ['mix', ...SUBJECTS]

/** "Challenge" button on a leaderboard row: pick a subject, then the challenger plays first. */
export function ChallengeButton({ opponentId, opponentName }: { opponentId: string; opponentName: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const offline = useOffline()
  const [subject, setSubject] = useState<TestSubject>('mix')
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  return (
    <>
      <Button variant="secondary" disabled={offline} onClick={() => ref.current?.showModal()}>
        Challenge
      </Button>
      <dialog ref={ref} aria-labelledby={`dlg-${opponentId}`} className="m-auto w-[calc(100%-32px)] max-w-[440px] rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 id={`dlg-${opponentId}`} className="text-h2">
            Challenge {opponentName}
          </h2>
          <p className="text-body text-muted">
            You go first: {CHALLENGE.questions} questions in {CHALLENGE.seconds} seconds. Then {opponentName} gets the same questions. Most right answers wins, and if it’s level, the faster one wins.
          </p>
          <div role="radiogroup" aria-label="Subject" className="flex flex-wrap gap-2">
            {CHOICES.map((s) => (
              <ChoiceChip key={s} label={s === 'mix' ? 'Any subject' : SUBJECT_LABEL[s]} selected={subject === s} onSelect={() => setSubject(s)} />
            ))}
          </div>
          {msg && (
            <p role="alert" className="text-small text-wrong">
              {msg}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" className="sm:flex-1" onClick={() => ref.current?.close()}>
              Not now
            </Button>
            <Button
              variant="primary"
              size="lg"
              className="sm:flex-1"
              disabled={pending || offline}
              aria-busy={pending}
              onClick={() =>
                start(async () => {
                  setMsg('')
                  const r = await createChallenge(opponentId, subject)
                  if (r && !r.ok) setMsg(r.message)
                })
              }
            >
              {pending ? 'Setting up…' : 'Start my turn'}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  )
}

export function DeclineButton({ id }: { id: string }) {
  const [pending, start] = useTransition()
  return (
    <Button variant="ghost" disabled={pending} onClick={() => start(() => declineChallenge(id))}>
      {pending ? 'Declining…' : 'Decline'}
    </Button>
  )
}
