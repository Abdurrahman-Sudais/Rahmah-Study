import type { Metadata } from 'next'
import { SetupForm } from './SetupForm'
import { getProfile, getQuestionCounts } from '@/lib/data'
import { MIX_SUBJECTS, orderSubjects } from '@/lib/types'

export const metadata: Metadata = { title: 'New practice test' }

/** ?subject=physics (from a subject card) or ?subjects=physics,chemistry ("Try again"); default the UTME four. */
export default async function PracticePage({ searchParams }: { searchParams: Promise<{ subject?: string; subjects?: string }> }) {
  const [{ subject, subjects }, profile, counts] = await Promise.all([searchParams, getProfile(), getQuestionCounts()])
  const asked = subjects ? orderSubjects(subjects.split(',')) : subject && subject !== 'mix' ? orderSubjects([subject]) : []
  const initial = asked.length ? asked : [...MIX_SUBJECTS]
  return <SetupForm name={profile.display_name} initialSubjects={initial} counts={counts} />
}
