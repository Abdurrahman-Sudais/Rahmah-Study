import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ResultsView } from '@/components/views/ResultsView'
import { getAttempts, getProfile, requireUser, type AttemptRow } from '@/lib/data'
import { percent } from '@/lib/scoring'
import { attemptSubjects } from '@/lib/types'

export const metadata: Metadata = { title: 'Results' }

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireUser()
  const [{ data: attempt }, profile, history] = await Promise.all([
    supabase.from('attempts').select('id, subject, total, correct, duration_s, time_limit_s, by_subject, started_at, created_at').eq('id', id).maybeSingle(),
    getProfile(),
    getAttempts(supabase, 200),
  ])
  if (!attempt) notFound()
  const a = attempt as AttemptRow
  const pct = percent(a.correct, a.total)
  // Personal best only against earlier tests of the same subject (or the same combination of subjects).
  const key = attemptSubjects(a).join()
  const sameSet = (h: AttemptRow) => attemptSubjects(h).join() === key
  const earlier = history.filter((h) => h.id !== a.id && sameSet(h) && h.created_at < a.created_at)
  const personalBest = earlier.length > 0 && earlier.every((h) => percent(h.correct, h.total) < pct)
  return <ResultsView a={a} name={profile.display_name} personalBest={personalBest} />
}
