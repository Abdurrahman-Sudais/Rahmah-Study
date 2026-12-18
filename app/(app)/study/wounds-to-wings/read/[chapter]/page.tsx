import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookChapterView } from '@/components/study/BookReader'
import { getBook } from '@/lib/notes'

type Props = { params: Promise<{ chapter: string }> }

/** /study/wounds-to-wings/read/3 is chapter three of the book. */
async function find({ params }: Props) {
  const { chapter } = await params
  const book = await getBook()
  const i = book.findIndex((c) => String(c.n) === chapter)
  return i < 0 ? null : { chapter: book[i], prev: book[i - 1], next: book[i + 1] }
}

export async function generateStaticParams() {
  return (await getBook()).map((c) => ({ chapter: String(c.n) }))
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props)
  return { title: found ? `Chapter ${found.chapter.n}: ${found.chapter.title}` : 'Wounds to Wings' }
}

export default async function BookChapterPage(props: Props) {
  const found = await find(props)
  if (!found) notFound()
  return <BookChapterView {...found} />
}
