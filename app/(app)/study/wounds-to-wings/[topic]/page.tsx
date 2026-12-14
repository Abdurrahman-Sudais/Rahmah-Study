import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NOVEL, TopicNotes } from '@/components/study/StudyViews'
import { getNovelNotes } from '@/lib/notes'

type Props = { params: Promise<{ topic: string }> }

/** /study/wounds-to-wings/3 is the third page of the guide. */
async function find({ params }: Props) {
  const { topic } = await params
  const topics = await getNovelNotes()
  const i = topics.findIndex((t) => String(t.order) === topic)
  return i < 0 ? null : { shelf: NOVEL, topic: topics[i], prev: topics[i - 1], next: topics[i + 1] }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.topic.title ?? 'Wounds to Wings' }
}

export default async function NovelTopicPage(props: Props) {
  const found = await find(props)
  if (!found) notFound()
  return <TopicNotes {...found} />
}
