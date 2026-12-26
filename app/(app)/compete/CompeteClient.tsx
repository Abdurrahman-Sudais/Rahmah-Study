'use client'
import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { useOffline } from '@/components/Offline'
import { CHALLENGE, challengeChoices, challengeSeconds, mixPool } from '@/lib/compete'
import { SUBJECT_LABEL, SUBJECTS, type Subject, type TestSubject } from '@/lib/types'
import { refreshWaiting } from '@/components/waiting-store'
import { createChallenge, declineChallenge } from './actions'


/**
 * "Challenge" button on a leaderboard row: pick a subject, then the challenger plays first. The other student's
 * subjects come first, and a mix uses the subjects you both take. "Choose other subjects" opens the rest, so you
 * can play to your own strengths; they see it isn't one of theirs and can decline.
 */
export function ChallengeButton({
  opponentId,
  opponentName,
  big = false,
  subjects = [...SUBJECTS],
  theirSubjects = null,
  mySubjects = null,
}: {
  opponentId: string
  opponentName: string
  big?: boolean
  subjects?: readonly Subject[]
  theirSubjects?: readonly Subject[] | null
  mySubjects?: readonly Subject[] | null
}) {
  const offered = challengeChoices(theirSubjects, subjects)
  const pool = mixPool(mySubjects, theirSubjects, subjects)
  const CHOICES: TestSubject[] = ['mix', ...offered]
  // Everything else, your own subjects first.
  const rest = subjects.filter((s) => !offered.includes(s))
  const extra = [...rest.filter((s) => mySubjects?.includes(s)), ...rest.filter((s) => !mySubjects?.includes(s))]
  const [showExtra, setShowExtra] = useState(false)
  const first = opponentName.split(' ')[0].slice(0, 16)
  const ref = useRef<HTMLDialogElement>(null)
  const offline = useOffline()
  const [subject, setSubject] = useState<TestSubject>('mix')
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  return (
    <>
      <Button variant={big ? 'primary' : 'secondary'} size={big ? 'lg' : 'md'} className={big ? 'w-full' : 'shrink-0'} disabled={offline} onClick={() => ref.current?.showModal()}>
        {big ? `Challenge ${first}` : 'Challenge'}
      </Button>
      <dialog ref={ref} aria-labelledby={`dlg-${opponentId}`} className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[440px] overflow-y-auto rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 id={`dlg-${opponentId}`} className="text-h2 break-words [overflow-wrap:anywhere]">
            Challenge {opponentName}
          </h2>
          <p className="text-body text-muted break-words [overflow-wrap:anywhere]">
            You go first: {CHALLENGE.questions} questions in {challengeSeconds(subject)} seconds{subject === 'mathematics' || subject === 'physics' || subject === 'chemistry' ? ', with extra time for working' : ''}. Then {opponentName} gets the same questions. Most right answers wins. The same score is a draw, and nobody gets XP for it.
          </p>
          <div role="radiogroup" aria-label="Subject" className="flex flex-wrap gap-2">
            {CHOICES.map((s) => (
              <ChoiceChip key={s} label={s === 'mix' ? 'Mix' : SUBJECT_LABEL[s]} selected={subject === s} onSelect={() => setSubject(s)} />
            ))}
          </div>
          <p className="text-small text-muted break-words [overflow-wrap:anywhere]">
            {subject === 'mix'
              ? `Mix of ${pool.map((s) => SUBJECT_LABEL[s]).join(', ')}${mySubjects && theirSubjects && pool.every((s) => mySubjects.includes(s)) ? ': subjects you both take.' : '.'}`
              : extra.includes(subject as Subject)
                ? `${first} doesn’t take ${SUBJECT_LABEL[subject]}, so they might decline.`
                : theirSubjects
                  ? `These are the subjects ${first} takes.`
                  : `${first} hasn’t picked their subjects yet, so every subject is here.`}
          </p>
          {extra.length > 0 &&
            (showExtra ? (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <p className="text-label">Other subjects</p>
                <div role="radiogroup" aria-label="Other subjects" className="flex flex-wrap gap-2">
                  {extra.map((s) => (
                    <ChoiceChip key={s} label={SUBJECT_LABEL[s]} selected={subject === s} onSelect={() => setSubject(s)} />
                  ))}
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setShowExtra(true)} className="min-h-11 self-start rounded-md text-label text-primary underline-offset-4 hover:underline">
                Choose other subjects
              </button>
            ))}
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

export function DeclineButton({ id, label = 'Decline' }: { id: string; label?: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button variant="ghost" disabled={pending} onClick={() => start(async () => {
        await declineChallenge(id)
        refreshWaiting()
        router.refresh()
      })}>
      {pending ? 'Declining…' : label}
    </Button>
  )
}
