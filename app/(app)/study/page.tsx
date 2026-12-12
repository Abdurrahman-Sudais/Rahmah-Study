import type { Metadata } from 'next'
import { StudyHome } from '@/components/study/StudyViews'
import { getNotes } from '@/lib/notes'
import { SUBJECTS, type Subject } from '@/lib/types'

export const metadata: Metadata = { title: 'Study notes' }

export default async function StudyPage() {
  const counts = await Promise.all(SUBJECTS.map(async (s) => [s, (await getNotes(s)).length] as const))
  return <StudyHome topicCounts={Object.fromEntries(counts) as Record<Subject, number>} />
}
