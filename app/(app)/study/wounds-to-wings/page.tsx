import type { Metadata } from 'next'
import { NOVEL, SubjectNotes } from '@/components/study/StudyViews'
import { getNovelNotes } from '@/lib/notes'

export const metadata: Metadata = { title: 'Wounds to Wings' }

/** The JAMB 2027 reading text: a study guide in our own words. The book itself comes from JAMB at registration. */
export default async function NovelPage() {
  return (
    <SubjectNotes
      shelf={NOVEL}
      topics={await getNovelNotes()}
      intro="JAMB 2027 UTME reading text by Samuel Adekoya. Every chapter retold, plus the characters, themes and quotes. Read the book itself too: JAMB gives you a copy when you register."
    />
  )
}
