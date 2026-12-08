export type Exam = 'JAMB' | 'WAEC' | 'NECO'

/** "JAMB 2019" → { exam: 'JAMB', year: 2019 }. Unknown formats return nulls rather than throwing. */
export function parseSource(source: string): { exam: Exam | null; year: number | null } {
  const m = /^\s*(JAMB|UTME|WAEC|WASSCE|NECO|SSCE)\b[\s\-/]*(\d{4})?/i.exec(source)
  if (!m) return { exam: null, year: null }
  const raw = m[1].toUpperCase()
  const exam: Exam = raw === 'UTME' ? 'JAMB' : raw === 'WASSCE' ? 'WAEC' : raw === 'SSCE' ? 'NECO' : (raw as Exam)
  const year = m[2] ? Number(m[2]) : null
  return { exam, year: year && year >= 1970 && year <= 2100 ? year : null }
}
