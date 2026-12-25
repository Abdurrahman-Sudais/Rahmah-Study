'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/data'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectAll } from '@/lib/supabase/select-all'
import { sendToUser } from '@/lib/push'
import { CHALLENGE, grade, outcome, timing } from '@/lib/compete'
import { getChallenge, loadPlayers, stateFor, type ChallengeRow } from '@/lib/compete-data'
import { isTestSubject, SUBJECT_LABEL, SUBJECTS, type PublicQuestion, type TestSubject } from '@/lib/types'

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
  const subjects = subject === 'mix' ? [...SUBJECTS] : [subject]
  const { data: bank, error } = await selectAll((from, to) => db.from('questions').select('id').in('subject', subjects).order('id').range(from, to))
  if (error || bank.length < CHALLENGE.questions) return { ok: false, message: 'Couldn’t load questions. Try another subject.' }
  const ids = pickRandom((bank as { id: string }[]).map((q) => q.id), CHALLENGE.questions)

  const { data, error: e2 } = await db.from('challenges').insert({ challenger: uid, opponent, subject, question_ids: ids }).select('id').single()
  if (e2 || !data) return { ok: false, message: 'Couldn’t create the challenge. Check your connection and try again.' }
  revalidatePath('/compete')
  redirect(`/compete/${data.id}`)
}

/** Starts this player's clock and hands over the questions, without the answers. */
export async function startChallenge(id: string): Promise<{ ok: true; questions: PublicQuestion[]; secondsLeft: number } | { ok: false; message: string }> {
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
  const { data: rows } = await db.from('questions').select('id, subject, source, question, options').in('id', c.question_ids)
  const byId = new Map((rows ?? []).map((r) => [r.id as string, r as PublicQuestion]))
  const questions = c.question_ids.map((q) => byId.get(q)).filter((q): q is PublicQuestion => Boolean(q))
  const used = Math.round((Date.now() - new Date(started).getTime()) / 1000)
  return { ok: true, questions, secondsLeft: Math.max(0, CHALLENGE.seconds - used) }
}

export async function submitChallenge(id: string, answers: Record<string, string>): Promise<{ ok: boolean; message?: string }> {
  const { uid } = await requireUser()
  const c = await getChallenge(id)
  if (!c || (c.challenger !== uid && c.opponent !== uid)) return { ok: false, message: 'Challenge not found.' }
  const me = c.challenger === uid ? 'challenger' : 'opponent'
  const started = me === 'challenger' ? c.c_started_at : c.o_started_at
  if (c.status !== me || !started) return { ok: false, message: 'This challenge isn’t waiting for you.' }

  const db = createAdminClient()
  const { data: key } = await db.from('questions').select('id, answer').in('id', c.question_ids)
  const graded = grade(c.question_ids, new Map((key ?? []).map((k) => [k.id as string, k.answer as string])), answers)
  const { timeS, late } = timing(started, new Date())
  const score = late ? 0 : graded.score
  const players = await loadPlayers()
  const myName = players.get(uid)?.name ?? 'Someone'
  const subject = SUBJECT_LABEL[c.subject as TestSubject] ?? 'a quiz'

  if (me === 'challenger') {
    const { error } = await db
      .from('challenges')
      .update({ c_answers: graded.picked, c_score: score, c_time_s: timeS, status: 'opponent' })
      .eq('id', id)
      .eq('status', 'challenger')
    if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
    await notify(c.opponent, `${myName} challenged you! ⚔️`, `${subject}: ${CHALLENGE.questions} questions, ${CHALLENGE.seconds} seconds. Can you beat ${score}/${CHALLENGE.questions}?`, `/compete/${id}`)
  } else {
    const { error } = await db
      .from('challenges')
      .update({ o_answers: graded.picked, o_score: score, o_time_s: timeS, status: 'done', finished_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'opponent')
    if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
    const w = outcome({ score: c.c_score ?? 0, timeS: c.c_time_s ?? 0 }, { score, timeS })
    const line = w === 'draw' ? 'It’s a draw!' : w === 'challenger' ? 'You won! 🏆' : `${myName} won this one.`
    await notify(c.challenger, `${myName} answered your challenge`, `${line} ${c.c_score ?? 0} to ${score} in ${subject}.`, `/compete/${id}`)
  }
  revalidatePath('/compete')
  revalidatePath(`/compete/${id}`)
  return { ok: true }
}

export async function declineChallenge(id: string): Promise<void> {
  const { uid } = await requireUser()
  const c: ChallengeRow | null = await getChallenge(id)
  if (!c || c.opponent !== uid || c.status !== 'opponent') return
  await createAdminClient().from('challenges').update({ status: 'declined', finished_at: new Date().toISOString() }).eq('id', id).eq('status', 'opponent')
  revalidatePath('/compete')
}

export async function setOnLeaderboard(on: boolean): Promise<void> {
  const { supabase, uid } = await requireUser()
  await supabase.from('profile').update({ on_leaderboard: on === true, updated_at: new Date().toISOString() }).eq('user_id', uid)
  revalidatePath('/compete')
}
