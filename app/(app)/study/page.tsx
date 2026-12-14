import type { Metadata } from 'next'
import { StudyHome } from '@/components/study/StudyViews'
import { getNotes, getNovelNotes } from '@/lib/notes'
import { SUBJECTS, type Subject } from '@/lib/types'

export const metadata: Metadata = { title: 'Study notes' }

export default async function StudyPage() {
  const [counts, novel] = await Promise.all([Promise.all(SUBJECTS.map(async (s) => [s, (await getNotes(s)).length] as const)), getNovelNotes()])
  return <StudyHome topicCounts={Object.fromEntries(counts) as Record<Subject, number>} novelTopics={novel.length} />
}
