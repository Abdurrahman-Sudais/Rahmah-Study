import 'server-only'
import type { Explanation, Subject } from '@/lib/types'

// Written explanations for every question in the bank, keyed by question id: one JSON file per subject.
// They give the answer away, so they're only read on the server and sent after a test is submitted (the
// review page sends just that test's questions), or with the offline bank, which already carries the answer
// key. Each subject's file is loaded the first time it's needed, then kept in memory.
type Table = Record<string, Explanation>

const FILES: Partial<Record<Subject, () => Promise<{ default: Table }>>> = {
  biology: () => import('@/data/explanations/biology.json'),
  chemistry: () => import('@/data/explanations/chemistry.json'),
  computer_studies: () => import('@/data/explanations/computer_studies.json'),
  english: () => import('@/data/explanations/english.json'),
  mathematics: () => import('@/data/explanations/mathematics.json'),
  physics: () => import('@/data/explanations/physics.json'),
  economics: () => import('@/data/explanations/economics.json'),
  commerce: () => import('@/data/explanations/commerce.json'),
  crs: () => import('@/data/explanations/crs.json'),
  irs: () => import('@/data/explanations/irs.json'),
  civic_education: () => import('@/data/explanations/civic_education.json'),
  government: () => import('@/data/explanations/government.json'),
  geography: () => import('@/data/explanations/geography.json'),
  literature: () => import('@/data/explanations/literature.json'),
  accounting: () => import('@/data/explanations/accounting.json'),
}

/** Question ids start with their subject's prefix: bio-001, chem-001, cs-001, eng-001, math-001, phy-001. */
const PREFIX: Record<string, Subject> = { bio: 'biology', chem: 'chemistry', cs: 'computer_studies', eng: 'english', math: 'mathematics', phy: 'physics', eco: 'economics', gov: 'government', lit: 'literature', com: 'commerce', acc: 'accounting', geo: 'geography', crs: 'crs', irs: 'irs', civ: 'civic_education' }

export function subjectOfId(id: string): Subject | undefined {
  return PREFIX[id.slice(0, id.indexOf('-'))]
}

const loaded = new Map<Subject, Promise<Table>>()
function table(subject: Subject): Promise<Table> {
  let t = loaded.get(subject)
  if (!t) {
    const file = FILES[subject]
    t = file ? file().then((m) => m.default) : Promise.resolve({} as Table) // none written yet
    loaded.set(subject, t)
  }
  return t
}

/** Explanations for these questions, loading only the subjects they come from. Ids without one are left out. */
export async function explanationsFor(ids: Iterable<string>): Promise<Record<string, Explanation>> {
  const bySubject = new Map<Subject, string[]>()
  for (const id of ids) {
    const s = subjectOfId(id)
    if (s) bySubject.set(s, [...(bySubject.get(s) ?? []), id])
  }
  const out: Record<string, Explanation> = {}
  await Promise.all(
    [...bySubject].map(async ([s, list]) => {
      const t = await table(s)
      for (const id of list) if (t[id]) out[id] = t[id]
    }),
  )
  return out
}
