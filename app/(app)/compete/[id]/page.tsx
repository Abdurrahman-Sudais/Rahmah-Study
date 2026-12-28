import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/data'
import { getChallenge, loadPlayers, stateFor, winnerOf } from '@/lib/compete-data'
import { createAdminClient } from '@/lib/supabase/admin'
import { explanationsFor } from '@/lib/explanations'
import { Avatar } from '@/components/ui/Avatar'
import { ButtonLink } from '@/components/ui/Button'
import { cx } from '@/lib/cx'
import { CHALLENGE, challengeLabel, challengeSeconds, challengeSubjects } from '@/lib/compete'
import type { Choice } from '@/lib/types'
import { ChallengePlay } from './ChallengePlay'
import { DeclineButton } from '../CompeteClient'
import { MathText } from '@/components/MathText'
import { QuestionImage } from '@/components/test/QuestionImage'

export const metadata: Metadata = { title: 'Challenge' }
export const dynamic = 'force-dynamic'

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { uid } = await requireUser()
  const c = await getChallenge(id)
  if (!c || (c.challenger !== uid && c.opponent !== uid)) notFound()

  const players = await loadPlayers()
  const iAmC = c.challenger === uid
  const themId = iAmC ? c.opponent : c.challenger
  const me = players.get(uid)
  const them = players.get(themId)
  const themName = them?.name ?? 'Your opponent'
  const state = stateFor(c, uid)
  const subject = challengeLabel(c)

  const head = (
    <div className="flex items-center justify-center gap-4">
      <div className="flex flex-col items-center gap-1">
        <Avatar name={me?.name ?? 'You'} url={me?.avatarUrl} size={56} />
        <span className="text-small font-semibold">You</span>
      </div>
      <span className="text-h2 text-muted">vs</span>
      <div className="flex flex-col items-center gap-1">
        <Avatar name={themName} url={them?.avatarUrl} size={56} />
        <span className="max-w-28 truncate text-small font-semibold">{themName}</span>
      </div>
    </div>
  )

  const back = (
    <ButtonLink href="/compete" variant="secondary" size="lg">
      Back to Compete
    </ButtonLink>
  )

  if (state === 'your-turn') {
    const started = iAmC ? c.c_started_at : c.o_started_at
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-5">
        <h1 className="sr-only">Challenge: {subject}</h1>
        {head}
        <p className="mx-auto w-fit max-w-full rounded-full bg-mint px-3 py-1 text-center text-label text-primary break-words">{subject}</p>
        {!iAmC && me?.subjects && challengeSubjects(c).some((s) => !me.subjects?.includes(s)) && (
          <p className="-mt-3 text-center text-small text-muted">Not one of your subjects. You can decline if you like.</p>
        )}
        <p className="text-center text-body text-muted break-words [overflow-wrap:anywhere]">You’ll see {iAmC ? 'their' : `${themName}’s`} score after your turn.</p>
        <ChallengePlay
          id={c.id}
          opponentName={themName}
          resumed={Boolean(started)}
          seconds={challengeSeconds(c.subject)}
          decline={!iAmC && !started ? <DeclineButton id={c.id} label="Not for me? Decline" /> : undefined}
        />
      </div>
    )
  }

  if (state === 'their-turn') {
    const myScore = (iAmC ? c.c_score : c.o_score) ?? 0
    const myTime = iAmC ? c.c_time_s : c.o_time_s
    const first = themName.split(' ')[0]
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-5">
        <h1 className="sr-only">Challenge: {subject}</h1>
        {head}
        <section className="flex flex-col items-center gap-1 rounded-md border border-border bg-surface px-5 py-6 text-center">
          <span className="text-small text-muted">Your score</span>
          <span className="text-display tabular-nums">
            {myScore}/{CHALLENGE.questions}
          </span>
          {myTime !== null && <span className="text-small text-muted">in {myTime}s</span>}
          <p className="mt-4 text-body font-semibold break-words [overflow-wrap:anywhere]">{first}’s turn</p>
        </section>
        {back}
      </div>
    )
  }

  if (state === 'declined' || state === 'expired') {
    const text =
      state === 'declined'
        ? iAmC
          ? `${themName} passed on this one.`
          : 'You passed on this one.'
        : `Time ran out on this one. Challenges stay open for ${CHALLENGE.expireHours} hours.`
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-5">
        <h1 className="sr-only">Challenge: {subject}</h1>
        {head}
        <p className="rounded-md border border-border bg-surface p-5 text-center text-body break-words [overflow-wrap:anywhere]">{text}</p>
        {back}
      </div>
    )
  }

  // Finished: both scores, then every question with the answers.
  const w = winnerOf(c)
  const won = w && w !== 'draw' && (w === 'challenger') === iAmC
  const mine = { score: (iAmC ? c.c_score : c.o_score) ?? 0, time: (iAmC ? c.c_time_s : c.o_time_s) ?? 0, answers: (iAmC ? c.c_answers : c.o_answers) ?? {} }
  const theirs = { score: (iAmC ? c.o_score : c.c_score) ?? 0, time: (iAmC ? c.o_time_s : c.c_time_s) ?? 0, answers: (iAmC ? c.o_answers : c.c_answers) ?? {} }
  const { data: rows } = await createAdminClient().from('questions').select('id, question, options, answer').in('id', c.question_ids)
  const byId = new Map((rows ?? []).map((r) => [r.id as string, r as { id: string; question: string; options: Record<Choice, string>; answer: Choice }]))
  const why = await explanationsFor(c.question_ids).catch(() => ({}) as Record<string, { why: string }>)

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <h1 className="text-center text-h1 break-words [overflow-wrap:anywhere]">{w === 'draw' ? 'It’s a draw! 🤝' : won ? 'You won! 🏆' : `${themName} won`}</h1>
      {head}
      <div className="flex gap-3">
        {[
          { label: 'You', s: mine },
          { label: themName, s: theirs },
        ].map((x, n) => (
          <div key={n} className={cx('flex flex-1 flex-col items-center gap-1 rounded-md border p-4', (n === 0) === Boolean(won) && w !== 'draw' ? 'border-primary bg-mint' : 'border-border bg-surface')}>
            <span className="max-w-full truncate text-small text-muted">{x.label}</span>
            <span className="text-display tabular-nums">{x.s.score}</span>
            <span className="text-small text-muted">{x.s.time}s</span>
          </div>
        ))}
      </div>
      <p className="text-center text-small text-muted">{subject}</p>

      <ol className="flex flex-col gap-3">
        {c.question_ids.map((qid, n) => {
          const q = byId.get(qid)
          if (!q) return null
          const a = mine.answers[qid] as Choice | undefined
          const b = theirs.answers[qid] as Choice | undefined
          return (
            <li key={qid} className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
              <p className="text-small text-muted">Question {n + 1}</p>
              <p className="text-body font-semibold whitespace-pre-line"><MathText text={q.question} /></p>
              <QuestionImage id={q.id} />
              <p className="text-body">
                <span className="font-semibold text-primary">Answer: {q.answer}.</span> <MathText text={q.options[q.answer]} />
              </p>
              <p className="text-small break-words [overflow-wrap:anywhere]">
                <span className={a === q.answer ? 'text-primary' : 'text-wrong'}>You: {a ? `${a} ${a === q.answer ? '✓' : '✗'}` : 'no answer'}</span>
                {' · '}
                <span className={b === q.answer ? 'text-primary' : 'text-wrong'}>
                  {themName}: {b ? `${b} ${b === q.answer ? '✓' : '✗'}` : 'no answer'}
                </span>
              </p>
              {why[qid]?.why && <p className="text-small text-muted whitespace-pre-line"><MathText text={why[qid].why} /></p>}
            </li>
          )
        })}
      </ol>
      {back}
    </div>
  )
}
