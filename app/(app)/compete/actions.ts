'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/data'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectAll } from '@/lib/supabase/select-all'
import { sendToUser } from '@/lib/push'
import { CHALLENGE, challengeLabel, challengeSeconds, grade, mixPool, outcome, timing } from '@/lib/compete'
import { forgetPlayers, getChallenge, loadPlayers, stateFor, type ChallengeRow } from '@/lib/compete-data'
import { hasPassage } from '@/lib/passages'
import { isLive } from '@/lib/retired'
import { isTestSubject, SUBJECTS, type PublicQuestion } from '@/lib/types'

/** A notification is a bonus: the challenge works without one. */
async function notify(uid: string, title: string, body: string, url: string) {
  try {
    await sendToUser(uid, { title, body, url })
  } catch {}
}

function pickRandom<T>(xs: T[], n: number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}

export async function createChallenge(opponent: string, subject: string): Promise<{ ok: false; message: string } | never> {
  const { uid } = await requireUser()
  if (!isTestSubject(subject)) return { ok: false, message: 'Pick a subject.' }
  if (opponent === uid) return { ok: false, message: 'You can’t challenge yourself.' }
  const players = await loadPlayers()
  const them = players.get(opponent)
  if (!them || !them.visible) return { ok: false, message: 'That student can’t be challenged right now.' }

  const db = createAdminClient()
  // A mix draws from the subjects both students take, so the other student knows they can take it on.
  const subjects = subject === 'mix' ? mixPool(players.get(uid)?.subjects ?? null, them.subjects, SUBJECTS) : [subject]
  const { data: bank, error } = await selectAll((from, to) => db.from('questions').select('id').in('subject', subjects).order('id').range(from, to))
  if (error || bank.length < CHALLENGE.questions) return { ok: false, message: 'Couldn’t load questions. Try another subject.' }
  // Passage questions are left out: a quick challenge has no room for reading a passage.
  const ids = pickRandom((bank as { id: string }[]).map((q) => q.id).filter((id) => !hasPassage(id) && isLive(id)), CHALLENGE.questions)

  const { data, error: e2 } = await db.from('challenges').insert({ challenger: uid, opponent, subject, question_ids: ids }).select('id').single()
  if (e2 || !data) return { ok: false, message: 'Couldn’t create the challenge. Check your connection and try again.' }
  revalidatePath('/compete')
  redirect(`/compete/${data.id}`)
}

/** Starts this player's clock and hands over the questions, without the answers. */
export async function startChallenge(
  id: string,
): Promise<{ ok: true; questions: PublicQuestion[]; key: Record<string, string>; saved: Record<string, string>; secondsLeft: number } | { ok: false; message: string }> {
  const { uid } = await requireUser()
  const c = await getChallenge(id)
  if (!c || (c.challenger !== uid && c.opponent !== uid)) return { ok: false, message: 'Challenge not found.' }
  if (stateFor(c, uid) !== 'your-turn') return { ok: false, message: 'This challenge isn’t waiting for you.' }

  const db = createAdminClient()
  const col = c.challenger === uid ? 'c_started_at' : 'o_started_at'
  let started = c[col]
  if (!started) {
    started = new Date().toISOString()
    await db.from('challenges').update({ [col]: started }).eq('id', id).is(col, null)
  }
  // The answer key goes to the phone so each tap is marked instantly. Each answer is still saved and
  // scored on the server, and only the first answer to a question counts.
  const { data: rows } = await db.from('questions').select('id, subject, source, question, options, answer').in('id', c.question_ids)
  const key: Record<string, string> = {}
  const byId = new Map(
    (rows ?? []).map((r) => {
      key[r.id as string] = r.answer as string
      const { answer: _answer, ...q } = r
      return [r.id as string, q as PublicQuestion]
    }),
  )
  const questions = c.question_ids.map((q) => byId.get(q)).filter((q): q is PublicQuestion => Boolean(q))
  const used = Math.round((Date.now() - new Date(started).getTime()) / 1000)
  const saved = (c.challenger === uid ? c.c_answers : c.o_answers) ?? {}
  return { ok: true, questions, key, saved, secondsLeft: Math.max(0, challengeSeconds(c.subject) - used) }
}

/**
 * Checks one answer the moment it's tapped and saves it. The first answer to a question is the one that counts.
 * Returns whether it was right and the right letter, so the player sees it straight away.
 */
export async function answerQuestion(id: string, qid: string, choice: string): Promise<{ ok: true; correct: boolean; answer: string } | { ok: false; message: string }> {
  const { uid } = await requireUser()
  const c = await getChallenge(id)
  if (!c || (c.challenger !== uid && c.opponent !== uid) || !c.question_ids.includes(qid) || !/^[A-D]$/.test(choice)) return { ok: false, message: 'Challenge not found.' }
  const me = c.challenger === uid ? 'challenger' : 'opponent'
  const started = me === 'challenger' ? c.c_started_at : c.o_started_at
  if (c.status !== me || !started) return { ok: false, message: 'This challenge isn’t waiting for you.' }
  if (timing(started, new Date(), challengeSeconds(c.subject)).late) return { ok: false, message: 'Time’s up!' }

  const db = createAdminClient()
  const { data: q } = await db.from('questions').select('answer').eq('id', qid).maybeSingle()
  if (!q) return { ok: false, message: 'Couldn’t check that answer.' }
  const col = me === 'challenger' ? 'c_answers' : 'o_answers'
  const saved = { ...((me === 'challenger' ? c.c_answers : c.o_answers) ?? {}) }
  const final = saved[qid] ?? choice
  if (!saved[qid]) {
    saved[qid] = choice
    const { error } = await db.from('challenges').update({ [col]: saved }).eq('id', id).eq('status', me)
    if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
  }
  return { ok: true, correct: final === q.answer, answer: q.answer as string }
}

export async function submitChallenge(id: string): Promise<{ ok: boolean; message?: string }> {
  const { uid } = await requireUser()
  const c = await getChallenge(id)
  if (!c || (c.challenger !== uid && c.opponent !== uid)) return { ok: false, message: 'Challenge not found.' }
  const me = c.challenger === uid ? 'challenger' : 'opponent'
  const started = me === 'challenger' ? c.c_started_at : c.o_started_at
  if (c.status !== me || !started) return { ok: false, message: 'This challenge isn’t waiting for you.' }

  const db = createAdminClient()
  const { data: key } = await db.from('questions').select('id, answer').in('id', c.question_ids)
  const answers = (me === 'challenger' ? c.c_answers : c.o_answers) ?? {}
  const graded = grade(c.question_ids, new Map((key ?? []).map((k) => [k.id as string, k.answer as string])), answers)
  const { timeS, late } = timing(started, new Date(), challengeSeconds(c.subject))
  const score = late ? 0 : graded.score
  const players = await loadPlayers()
  const myName = players.get(uid)?.name ?? 'Someone'
  const subject = challengeLabel(c)

  if (me === 'challenger') {
    const { error } = await db
      .from('challenges')
      .update({ c_answers: graded.picked, c_score: score, c_time_s: timeS, status: 'opponent' })
      .eq('id', id)
      .eq('status', 'challenger')
    if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
    await notify(c.opponent, `${myName} challenged you! ⚔️`, `${subject} · ${CHALLENGE.questions} questions, ${challengeSeconds(c.subject)} seconds. Think you can win?`, `/compete/${id}`)
  } else {
    const { error } = await db
      .from('challenges')
      .update({ o_answers: graded.picked, o_score: score, o_time_s: timeS, status: 'done', finished_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'opponent')
    if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
    const w = outcome({ score: c.c_score ?? 0, timeS: c.c_time_s ?? 0 }, { score, timeS })
    const line = w === 'draw' ? 'It’s a draw!' : w === 'challenger' ? 'You won! 🏆' : `${myName} won this one.`
    await notify(c.challenger, `${myName} answered your challenge`, `${line} ${c.c_score ?? 0} to ${score} (${subject}).`, `/compete/${id}`)
  }
  revalidatePath('/compete')
  revalidatePath(`/compete/${id}`)
  return { ok: true }
}

export async function declineChallenge(id: string): Promise<void> {
  const { uid } = await requireUser()
  const c: ChallengeRow | null = await getChallenge(id)
  // Once their clock has started they've seen the questions, so it's too late to say no.
  if (!c || c.opponent !== uid || c.status !== 'opponent' || c.o_started_at) return
  await createAdminClient()
    .from('challenges')
    .update({ status: 'declined', finished_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'opponent')
    .is('o_started_at', null)
  revalidatePath('/compete')
}

export async function setOnLeaderboard(on: boolean): Promise<void> {
  const { uid } = await requireUser()
  // Not a column students can change themselves, so the server saves it, for their own row only.
  await createAdminClient().from('profile').update({ on_leaderboard: on === true, updated_at: new Date().toISOString() }).eq('user_id', uid)
  forgetPlayers()
  revalidatePath('/compete')
}

/** How many challenges are waiting for this student to play: the red dot on the Compete tab. */
export async function waitingCount(): Promise<number> {
  const { uid } = await requireUser()
  const since = new Date(Date.now() - CHALLENGE.expireHours * 3_600_000).toISOString()
  const { count } = await createAdminClient()
    .from('challenges')
    .select('id', { count: 'exact', head: true })
    .or(`and(opponent.eq.${uid},status.eq.opponent),and(challenger.eq.${uid},status.eq.challenger)`)
    .gte('created_at', since)
  return count ?? 0
}

/** The badge count, plus a fingerprint that changes when any of this student's challenges moves on. */
export async function competePulse(): Promise<{ waiting: number; sig: string }> {
  const { uid } = await requireUser()
  const [waiting, latest] = await Promise.all([
    waitingCount(),
    createAdminClient()
      .from('challenges')
      .select('id, status')
      .or(`challenger.eq.${uid},opponent.eq.${uid}`)
      .order('created_at', { ascending: false })
      .limit(30),
  ])
  const sig = (latest.data ?? []).map((c) => `${(c.id as string).slice(0, 8)}${(c.status as string)[0]}`).join('')
  return { waiting, sig }
}
