import type { Passage } from './passage-order'
export const SUBJECTS = [
  'mathematics', 'biology', 'physics', 'chemistry', 'english', 'computer_studies',
  'economics', 'government', 'literature', 'commerce', 'accounting', 'geography', 'crs', 'irs', 'civic_education',
] as const
/** The original six: shown on Home until a student picks their own subjects. */
export const CORE_SUBJECTS = ['mathematics', 'biology', 'physics', 'chemistry', 'english', 'computer_studies'] as const

/** Quick picks for the usual JAMB/WAEC combinations. */
export const SUBJECT_GROUPS: { name: string; subjects: readonly Subject[] }[] = [
  { name: 'Science', subjects: ['english', 'mathematics', 'biology', 'chemistry', 'physics'] },
  { name: 'Arts', subjects: ['english', 'literature', 'government', 'crs', 'civic_education'] },
  { name: 'Commercial', subjects: ['english', 'mathematics', 'economics', 'commerce', 'accounting'] },
  { name: 'Social science', subjects: ['english', 'economics', 'government', 'geography'] },
]

/** The valid subjects from a submitted form (the "subjects" checkboxes), in the app's order. */
export function pickedSubjects(form: FormData): Subject[] {
  const sent = form.getAll('subjects').map(String)
  return SUBJECTS.filter((s) => sent.includes(s))
}

/** A student's chosen subjects, in the app's usual order; the original six if they haven't chosen. */
export function mySubjects(chosen: readonly string[] | null | undefined): Subject[] {
  const picked = SUBJECTS.filter((s) => chosen?.includes(s))
  return picked.length ? picked : [...CORE_SUBJECTS]
}
export type Subject = (typeof SUBJECTS)[number]
/** The four UTME subjects: the "UTME four" quick pick on Practise. */
export const MIX_SUBJECTS = ['biology', 'physics', 'chemistry', 'english'] as const satisfies readonly Subject[]
/** A student's own UTME four: English plus up to three of their other subjects; the science four if they haven't chosen. */
export function utmeFour(chosen: readonly string[] | null | undefined): Subject[] {
  const own = SUBJECTS.filter((s) => s !== 'english' && chosen?.includes(s))
  return own.length ? orderSubjects(['english', ...own.slice(0, 3)]) : [...MIX_SUBJECTS]
}
/** How a test is saved: its one subject, or 'mix' for any test of two or more (by_subject says which). */
export type TestSubject = Subject | 'mix'
export const CHOICES = ['A', 'B', 'C', 'D'] as const
export type Choice = (typeof CHOICES)[number]
/** Why the answer is right (`why`), plus a note on each wrong option, keyed by its letter. */
export type Explanation = { why: string } & Partial<Record<Choice, string>>

export const SUBJECT_LABEL: Record<TestSubject, string> = {
  biology: 'Biology',
  physics: 'Physics',
  chemistry: 'Chemistry',
  english: 'English',
  computer_studies: 'Computer Studies',
  mathematics: 'Mathematics',
  economics: 'Economics',
  government: 'Government',
  literature: 'Literature in English',
  commerce: 'Commerce',
  accounting: 'Accounting',
  geography: 'Geography',
  crs: 'CRS',
  irs: 'IRS',
  civic_education: 'Civic Education',
  mix: 'UTME mix',
}
export const SUBJECT_ABBREV: Record<Subject, string> = {
  biology: 'Bi',
  physics: 'Ph',
  chemistry: 'Ch',
  english: 'En',
  computer_studies: 'Cs',
  mathematics: 'Ma',
  economics: 'Ec',
  government: 'Gv',
  literature: 'Li',
  commerce: 'Cm',
  accounting: 'Ac',
  geography: 'Ge',
  crs: 'Cr',
  irs: 'Ir',
  civic_education: 'Cv',
}

export const QUESTION_COUNTS = [20, 40, 100] as const
export const TIME_LIMITS_MIN = [15, 30, 60, 120] as const

/** What the browser is allowed to see before submitting: no `answer`. */
export interface PublicQuestion {
  id: string
  subject: Subject
  source: string
  question: string
  options: Record<Choice, string>
  /** The comprehension or cloze passage it is about, if any. */
  passage?: Passage
}

export interface AnswerKeyQuestion {
  id: string
  subject: Subject
  answer: Choice
}

export function isSubject(x: unknown): x is Subject {
  return typeof x === 'string' && (SUBJECTS as readonly string[]).includes(x)
}
export function isTestSubject(x: unknown): x is TestSubject {
  return x === 'mix' || isSubject(x)
}
export function isChoice(x: unknown): x is Choice {
  return typeof x === 'string' && (CHOICES as readonly string[]).includes(x)
}

/** Known subjects from a list, de-duplicated and in the app's order; anything else is dropped. */
export function orderSubjects(xs: readonly unknown[]): Subject[] {
  return SUBJECTS.filter((s) => xs.includes(s))
}

const isUtmeFour = (s: readonly Subject[]) => s.length === MIX_SUBJECTS.length && MIX_SUBJECTS.every((m) => s.includes(m))

/** A name for a set of subjects: "Physics", "Physics & Chemistry", "UTME mix", "All subjects"… */
export function subjectsLabel(xs: readonly Subject[]): string {
  const s = orderSubjects(xs)
  if (s.length === 0) return 'Practice'
  if (s.length === 1) return SUBJECT_LABEL[s[0]]
  if (isUtmeFour(s)) return SUBJECT_LABEL.mix
  if (s.length === SUBJECTS.length) return 'All subjects'
  const names = s.map((x) => SUBJECT_LABEL[x])
  return names.length <= 3 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : `${names.length} subjects`
}

/** The subjects a saved test covered. Older mixed tests without a breakdown were the UTME four. */
export function attemptSubjects(a: { subject: TestSubject; by_subject?: Partial<Record<Subject, unknown>> | null }): Subject[] {
  if (a.subject !== 'mix') return [a.subject]
  const keys = orderSubjects(Object.keys(a.by_subject ?? {}))
  return keys.length ? keys : [...MIX_SUBJECTS]
}

export function attemptLabel(a: Parameters<typeof attemptSubjects>[0]): string {
  return subjectsLabel(attemptSubjects(a))
}
