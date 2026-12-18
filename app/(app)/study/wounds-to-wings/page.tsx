import type { Metadata } from 'next'
import { NOVEL, SubjectNotes } from '@/components/study/StudyViews'
import { ReadBookCard } from '@/components/study/BookReader'
import { getBook, getNovelNotes } from '@/lib/notes'

export const metadata: Metadata = { title: 'Wounds to Wings' }

/** The JAMB 2027 reading text: the study guide, with the full book a tap away. */
export default async function NovelPage() {
  return (
    <SubjectNotes
      shelf={NOVEL}
      topics={await getNovelNotes()}
      intro="JAMB 2027 UTME reading text by Samuel Adekoya. Every chapter retold, plus the characters, themes and quotes. Read the whole book too, chapter by chapter."
      lead={<ReadBookCard chapters={await getBook()} />}
    />
  )
}
