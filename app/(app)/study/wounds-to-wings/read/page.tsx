import type { Metadata } from 'next'
import { BookContents } from '@/components/study/BookReader'
import { getBook } from '@/lib/notes'

export const metadata: Metadata = { title: 'Read Wounds to Wings' }

export default async function ReadBookPage() {
  return <BookContents chapters={await getBook()} />
}
