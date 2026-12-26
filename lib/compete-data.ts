import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { selectAll } from '@/lib/supabase/select-all'
import { isAdminEmail } from '@/lib/env'
import { champions, isExpired, outcome, rankRows, weekStartIso, winRate, XP, type BoardRow, type Period, type Side } from '@/lib/compete'
import { dateKey, visibleStreak } from '@/lib/streak'
import { SUBJECTS, type Subject, type TestSubject } from '@/lib/types'

export interface Player {
  id: string
  name: string
  avatarUrl: string | null
  visible: boolean
  /** The subjects they chose at sign-up or in Settings; null if they haven't chosen. */
  subjects: Subject[] | null
}

// Names and photos change rarely, so the list is kept for a minute instead of being fetched on every page.
let playersCache: { at: number; data: Promise<Map<string, Player>> } | null = null
const PLAYERS_TTL = 60_000

/** Every student (admins left out), by id. */
export function loadPlayers(): Promise<Map<string, Player>> {
  if (playersCache && Date.now() - playersCache.at < PLAYERS_TTL) return playersCache.data
  const data = fetchPlayers()
  playersCache = { at: Date.now(), data }
  data.catch(() => (playersCache = null))
  return data
}

/** After a student changes their name, photo or leaderboard setting. */
export function forgetPlayers() {
  playersCache = null
}

async function fetchPlayers(): Promise<Map<string, Player>> {
  const db = createAdminClient()
  const [users, profiles] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    db.from('profile').select('user_id, display_name, avatar_url, on_leaderboard, subjects'),
  ])
  if (users.error) throw users.error
  const byId = new Map((profiles.data ?? []).map((p) => [p.user_id as string, p]))
  const out = new Map<string, Player>()
  for (const u of users.data.users) {
    if (isAdminEmail(u.email)) continue
    const p = byId.get(u.id)
    out.set(u.id, {
      id: u.id,
      name: (p?.display_name as string | undefined) ?? u.email?.split('@')[0] ?? 'Student',
      avatarUrl: (p?.avatar_url as string | null | undefined) ?? null,
      visible: (p?.on_leaderboard as boolean | undefined) ?? true,
      subjects: chosen(p?.subjects),
    })
  }
  return out
}

function chosen(raw: unknown): Subject[] | null {
  if (!Array.isArray(raw)) return null
  const xs = SUBJECTS.filter((s) => raw.includes(s))
  return xs.length ? xs : null
}

/** Everyone in first place this week: they get the badge next to their name. */
export async function loadChampions(): Promise<Set<string>> {
  return champions(await loadBoard('week'))
}

export interface ChallengeRow {
  id: string
  challenger: string
  opponent: string
  subject: TestSubject
  question_ids: string[]
  status: 'challenger' | 'opponent' | 'done' | 'declined'
  c_started_at: string | null
  c_answers: Record<string, string> | null
  c_score: number | null
  c_time_s: number | null
  o_started_at: string | null
  o_answers: Record<string, string> | null
  o_score: number | null
  o_time_s: number | null
  created_at: string
  finished_at: string | null
}

export function winnerOf(c: ChallengeRow): Side | 'draw' | null {
  if (c.status !== 'done' || c.c_score === null || c.o_score === null) return null
  return outcome({ score: c.c_score, timeS: c.c_time_s ?? 0 }, { score: c.o_score, timeS: c.o_time_s ?? 0 })
}

/** XP per student for the week (Monday to now, Lagos time) or for all time. Hidden students are left out. */
export async function loadBoard(period: Period, now = new Date()): Promise<(BoardRow & { rank: number })[]> {
  const db = createAdminClient()
  const since = period === 'week' ? weekStartIso(now) : null
  const [players, attempts, challenges] = await Promise.all([
    loadPlayers(),
    selectAll((from, to) => {
      const q = db.from('attempts').select('user_id, correct').order('id').range(from, to)
      return since ? q.gte('created_at', since) : q
    }),
    selectAll((from, to) => {
      const q = db.from('challenges').select('challenger, opponent, status, c_score, o_score, c_time_s, o_time_s').eq('status', 'done').order('id').range(from, to)
      return since ? q.gte('finished_at', since) : q
    }),
  ])
  const xp = new Map<string, { xp: number; wins: number }>()
  const add = (id: string, n: number, win = 0) => {
    const cur = xp.get(id) ?? { xp: 0, wins: 0 }
    xp.set(id, { xp: cur.xp + n, wins: cur.wins + win })
  }
  for (const a of (attempts.data ?? []) as { user_id: string; correct: number }[]) add(a.user_id, a.correct)
  for (const c of (challenges.data ?? []) as ChallengeRow[]) {
    const w = winnerOf(c)
    if (w === 'draw') {
      add(c.challenger, XP.draw)
      add(c.opponent, XP.draw)
    } else if (w) add(w === 'challenger' ? c.challenger : c.opponent, XP.win, 1)
  }
  const rows: BoardRow[] = []
  for (const p of players.values()) {
    if (!p.visible) continue
    const s = xp.get(p.id) ?? { xp: 0, wins: 0 }
    rows.push({ id: p.id, name: p.name, avatarUrl: p.avatarUrl, xp: s.xp, wins: s.wins })
  }
  return rankRows(rows)
}

export async function getChallenge(id: string): Promise<ChallengeRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { data } = await createAdminClient().from('challenges').select('*').eq('id', id).maybeSingle()
  return (data as ChallengeRow | null) ?? null
}

export type ChallengeState = 'your-turn' | 'their-turn' | 'done' | 'declined' | 'expired'

export function stateFor(c: ChallengeRow, uid: string, now = new Date()): ChallengeState {
  if (c.status === 'done') return 'done'
  if (c.status === 'declined') return 'declined'
  if (isExpired(c.created_at, now)) return 'expired'
  const mine = c.challenger === uid ? 'challenger' : 'opponent'
  return c.status === mine ? 'your-turn' : 'their-turn'
}

/** This student's last 30 challenges, newest first. */
export async function myChallenges(uid: string): Promise<ChallengeRow[]> {
  const { data } = await createAdminClient()
    .from('challenges')
    .select('*')
    .or(`challenger.eq.${uid},opponent.eq.${uid}`)
    .order('created_at', { ascending: false })
    .limit(30)
  return (data ?? []) as ChallengeRow[]
}

export interface PlayerProfile {
  player: Player
  week: { rank: number | null; xp: number }
  all: { rank: number | null; xp: number }
  tests: number
  average: number | null
  record: { wins: number; losses: number; draws: number }
  /** Head to head with the student looking at the page. */
  versus: { wins: number; losses: number; draws: number }
  winRate: number | null
  streak: { current: number; best: number }
  /** Their last few finished challenges, newest first, from their side. */
  recent: { id: string; opponent: string; subject: string; questionIds: string[]; result: 'won' | 'lost' | 'draw'; score: number; theirScore: number; at: string }[]
  champion: boolean
}

/** What a student sees when they tap someone on the leaderboard. Null if hidden or unknown. */
export async function loadPlayerProfile(id: string, viewer: string): Promise<PlayerProfile | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const players = await loadPlayers()
  const player = players.get(id)
  if (!player || (!player.visible && id !== viewer)) return null
  const db = createAdminClient()
  const [week, all, attempts, done, prof] = await Promise.all([
    loadBoard('week'),
    loadBoard('all'),
    selectAll((from, to) => db.from('attempts').select('correct, total').eq('user_id', id).order('id').range(from, to)),
    selectAll((from, to) =>
      db.from('challenges').select('*').eq('status', 'done').or(`challenger.eq.${id},opponent.eq.${id}`).order('id').range(from, to),
    ),
    db.from('profile').select('streak_current, streak_best, last_practice_date').eq('user_id', id).maybeSingle(),
  ])
  const rows = (attempts.data ?? []) as { correct: number; total: number }[]
  const t = rows.reduce((a, r) => ({ c: a.c + r.correct, n: a.n + r.total }), { c: 0, n: 0 })
  const record = { wins: 0, losses: 0, draws: 0 }
  const versus = { wins: 0, losses: 0, draws: 0 }
  const games: PlayerProfile['recent'] = []
  for (const c of (done.data ?? []) as ChallengeRow[]) {
    const w = winnerOf(c)
    if (!w) continue
    const side = c.challenger === id ? 'challenger' : 'opponent'
    const other = side === 'challenger' ? c.opponent : c.challenger
    const key = w === 'draw' ? 'draws' : w === side ? 'wins' : 'losses'
    record[key]++
    if (other === viewer) versus[key]++
    const mineC = side === 'challenger'
    games.push({
      id: c.id,
      opponent: other,
      subject: c.subject,
      questionIds: c.question_ids,
      result: key === 'wins' ? 'won' : key === 'losses' ? 'lost' : 'draw',
      score: (mineC ? c.c_score : c.o_score) ?? 0,
      theirScore: (mineC ? c.o_score : c.c_score) ?? 0,
      at: c.finished_at ?? c.created_at,
    })
  }
  games.sort((x, y) => y.at.localeCompare(x.at))
  const pr = prof.data as { streak_current: number; streak_best: number; last_practice_date: string | null } | null
  const streak = pr
    ? { current: visibleStreak({ current: pr.streak_current, best: pr.streak_best, lastDay: pr.last_practice_date }, dateKey(new Date())).current, best: pr.streak_best }
    : { current: 0, best: 0 }
  const w = week.find((r) => r.id === id)
  const a = all.find((r) => r.id === id)
  return {
    player,
    week: { rank: w?.rank ?? null, xp: w?.xp ?? 0 },
    all: { rank: a?.rank ?? null, xp: a?.xp ?? 0 },
    tests: rows.length,
    average: t.n ? Math.round((t.c / t.n) * 100) : null,
    record,
    versus,
    winRate: winRate(record),
    streak,
    recent: games.slice(0, 5),
    champion: champions(week).has(id),
  }
}
