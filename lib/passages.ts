import data from '@/data/passages.json'
import { groupByPassage, type Passage } from './passage-order'

// Server only: every passage, and which questions belong to which. Kept in the repo like the topic map.
const P = data.passages as Record<string, { title: string; text: string }>
const Q = data.q as Record<string, string>

export function passageOf(questionId: string): Passage | undefined {
  const id = Q[questionId]
  const p = id ? P[id] : undefined
  return p && { id, ...p }
}

export function hasPassage(questionId: string): boolean {
  return questionId in Q
}

/** Adds the passage to a question that has one. */
export function withPassage<T extends { id: string }>(q: T): T & { passage?: Passage } {
  const passage = passageOf(q.id)
  return passage ? { ...q, passage } : q
}

/** Question ids reordered so each passage's questions sit together, in id order. */
export function groupIds(ids: readonly string[]): string[] {
  return groupByPassage(ids, (id) => Q[id], (a, b) => a.localeCompare(b, 'en', { numeric: true }))
}
