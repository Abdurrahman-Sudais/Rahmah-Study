import type { Metadata } from 'next'
import { SetupForm } from './SetupForm'
import { MockCard } from '@/components/test/MockCard'
import { getProfile, getQuestionCounts } from '@/lib/data'
import { orderSubjects, utmeFour } from '@/lib/types'

export const metadata: Metadata = { title: 'New practice test' }

/** ?subject=physics (from a subject card) or ?subjects=physics,chemistry ("Try again"); default the student's UTME four. */
export default async function PracticePage({ searchParams }: { searchParams: Promise<{ subject?: string; subjects?: string }> }) {
  const [{ subject, subjects }, profile, counts] = await Promise.all([searchParams, getProfile(), getQuestionCounts()])
  const asked = subjects ? orderSubjects(subjects.split(',')) : subject && subject !== 'mix' ? orderSubjects([subject]) : []
  const utme = utmeFour(profile.subjects)
  const initial = asked.length ? asked : utme
  return (
    <div className="flex flex-col gap-8">
      <SetupForm name={profile.display_name} initialSubjects={initial} utme={utme} counts={counts} />
      {counts.english > 0 && (
        <div className="mx-auto w-full max-w-[640px]">
          <MockCard counts={counts} initial={initial} />
        </div>
      )}
    </div>
  )
}
