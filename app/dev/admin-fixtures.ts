// Sample data for the admin dashboard preview: two students sharing the backend. Dev preview only.
import { studentStats, type AdminAttempt } from '@/lib/admin-stats'
import type { AttemptQuestion, StudentWithStats } from '@/lib/admin-data'
import { attemptsFixture, reviewFixture, TODAY } from './fixtures'

const RAHMAH = '11111111-1111-4111-8111-111111111111'
const RAHEEM = '22222222-2222-4222-8222-222222222222'

const rahmahAttempts: AdminAttempt[] = attemptsFixture.map((a) => ({
  ...a,
  user_id: RAHMAH,
  started_at: new Date(a.started_at).toISOString(),
  created_at: new Date(a.created_at).toISOString(),
}))

let n = 0
function att(day: string, time: string, subject: AdminAttempt['subject'], correct: number, total: number, minutes: number): AdminAttempt {
  const iso = new Date(`${day}T${time}:00+01:00`).toISOString()
  const by = subject === 'mix'
    ? { biology: { total: total / 4, correct: Math.round(correct / 4) }, physics: { total: total / 4, correct: Math.round(correct / 4) - 1 }, chemistry: { total: total / 4, correct: Math.round(correct / 4) }, english: { total: total / 4, correct: Math.round(correct / 4) + 1 } }
    : { [subject]: { total, correct } }
  return { id: `bbbbbbbb-0000-4000-8000-${String(++n).padStart(12, '0')}`, user_id: RAHEEM, subject, total, correct, duration_s: minutes * 60 + 17, time_limit_s: total >= 40 ? 3600 : 1800, by_subject: by, started_at: iso, created_at: iso }
}

const raheemAttempts: AdminAttempt[] = [
  att('2026-12-08', '17:05', 'mathematics', 11, 20, 24),
  att('2026-12-07', '21:15', 'physics', 14, 20, 22),
  att('2026-12-06', '16:40', 'mix', 22, 40, 51),
  att('2026-12-04', '20:05', 'chemistry', 9, 20, 18),
  att('2026-12-03', '19:30', 'physics', 12, 20, 25),
  att('2026-12-01', '18:00', 'english', 13, 20, 14),
  att('2026-11-29', '10:10', 'biology', 11, 20, 20),
]

function student(id: string, name: string, email: string, attempts: AdminAttempt[], jambDate: string, days: number): StudentWithStats {
  const sorted = [...attempts].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return { id, name, email, jambDate, joined: '2026-11-20T10:00:00Z', lastSignIn: sorted[0]?.created_at ?? null, avatarUrl: null, attempts: sorted, stats: studentStats(sorted, TODAY, days) }
}

export const adminStudents = (days = 14): StudentWithStats[] => [
  student(RAHMAH, 'Rahmah', 'rahmah@example.com', rahmahAttempts, '2027-04-15', days),
  student(RAHEEM, 'Abdurraheem', 'abdurraheem@example.com', raheemAttempts, '2027-04-15', days),
]

export async function adminAttemptFixture(): Promise<{ a: AdminAttempt; who: { id: string; name: string }; questions: AttemptQuestion[] }> {
  const a = rahmahAttempts[0]
  const questions = (await reviewFixture()).map((q, i) => ({ ...q, position: i, isCorrect: q.chosen === q.answer }))
  return { a, who: { id: RAHMAH, name: 'Rahmah' }, questions }
}
