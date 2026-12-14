import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SubjectNotes, subjectShelf } from '@/components/study/StudyViews'
import { getNotes } from '@/lib/notes'
import { isSubject, SUBJECT_LABEL } from '@/lib/types'

type Props = { params: Promise<{ subject: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject } = await params
  return { title: isSubject(subject) ? `${SUBJECT_LABEL[subject]} notes` : 'Study notes' }
}

export default async function SubjectNotesPage({ params }: Props) {
  const { subject } = await params
  if (!isSubject(subject)) notFound()
  return <SubjectNotes shelf={subjectShelf(subject)} topics={await getNotes(subject)} />
}
