export const SUBJECTS = ['biology', 'physics', 'chemistry', 'english'] as const
export type Subject = (typeof SUBJECTS)[number]
export type TestSubject = Subject | 'mix'
export const CHOICES = ['A', 'B', 'C', 'D'] as const
export type Choice = (typeof CHOICES)[number]

export const SUBJECT_LABEL: Record<TestSubject, string> = {
  biology: 'Biology',
  physics: 'Physics',
  chemistry: 'Chemistry',
  english: 'English',
  mix: 'UTME mix',
}
export const SUBJECT_ABBREV: Record<Subject, string> = {
  biology: 'Bi',
  physics: 'Ph',
  chemistry: 'Ch',
  english: 'En',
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
