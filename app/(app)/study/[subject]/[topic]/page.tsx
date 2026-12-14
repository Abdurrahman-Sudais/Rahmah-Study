import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { TopicNotes, subjectShelf } from '@/components/study/StudyViews'
import { getNotes } from '@/lib/notes'
import { isSubject } from '@/lib/types'

type Props = { params: Promise<{ subject: string; topic: string }> }

/** /study/physics/3 is the third Physics topic. */
async function find({ params }: Props) {
  const { subject, topic } = await params
  if (!isSubject(subject)) return null
  const topics = await getNotes(subject)
  const i = topics.findIndex((t) => String(t.order) === topic)
  return i < 0 ? null : { shelf: subjectShelf(subject), topic: topics[i], prev: topics[i - 1], next: topics[i + 1] }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.topic.title ?? 'Study notes' }
}

export default async function TopicPage(props: Props) {
  const found = await find(props)
  if (!found) notFound()
  return <TopicNotes {...found} />
}
