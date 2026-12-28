import 'server-only'
import type { Subject } from '@/lib/types'

// Study notes, one JSON file per subject (made by scripts/import-notes.mjs). Read on the server only, so the
// phone downloads just the topic being read. Each file is loaded the first time it's needed, then kept in memory.
export interface NoteTopic {
  order: number
  title: string
  summary: string
  words: number
  content: string
}

const FILES: Partial<Record<Subject, () => Promise<{ default: NoteTopic[] }>>> = {
  biology: () => import('@/data/notes/biology.json'),
  chemistry: () => import('@/data/notes/chemistry.json'),
  computer_studies: () => import('@/data/notes/computer_studies.json'),
  english: () => import('@/data/notes/english.json'),
  mathematics: () => import('@/data/notes/mathematics.json'),
  physics: () => import('@/data/notes/physics.json'),
  crs: () => import('@/data/notes/crs.json'),
  irs: () => import('@/data/notes/irs.json'),
  geography: () => import('@/data/notes/geography.json'),
  accounting: () => import('@/data/notes/accounting.json'),
  economics: () => import('@/data/notes/economics.json'),
  commerce: () => import('@/data/notes/commerce.json'),
  literature: () => import('@/data/notes/literature.json'),
  government: () => import('@/data/notes/government.json'),
  civic_education: () => import('@/data/notes/civic_education.json'),
}

export async function getNotes(subject: Subject): Promise<NoteTopic[]> {
  const file = FILES[subject]
  return file ? (await file()).default : [] // no notes for this subject yet
}

/** The study guide for the JAMB 2027 reading text, Wounds to Wings, written in our own words from the book. */
export async function getNovelNotes(): Promise<NoteTopic[]> {
  return (await import('@/data/notes/novel.json')).default
}

/** About 180 words a minute: these are notes to work through, not skim. */
export const readMinutes = (words: number) => Math.max(1, Math.round(words / 180))

/** The full text of the JAMB 2027 novel, typed from the copy the family owns. Server only: 180 KB. */
export async function getBook(): Promise<import('@/components/study/BookReader').BookChapter[]> {
  return (await import('@/data/book.json')).default
}
