import { SUBJECT_LABEL, subjectsLabel, type Choice, type PublicQuestion, type Subject, type TestSubject } from './types'

const KEY = 'rpr-test-v1'

export interface StoredTest {
  token: string
  subject: TestSubject
  /** The subjects chosen for this test (missing on tests saved before multi-subject tests existed). */
  subjects?: Subject[]
  questions: PublicQuestion[]
  limitS: number
  /** Device clock when the test began; the countdown runs from this so refreshes don't reset it. */
  clientStartedAt: number
  answers: Record<string, Choice>
  current: number
  /** Set when a submit couldn't reach the server; retried when she's back online. */
  pendingSubmit?: boolean
  /** Built on the phone without internet (no token): marked on the phone and synced later. */
  offline?: boolean
  localId?: string
}

export function loadTest(): StoredTest | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const t = JSON.parse(raw) as StoredTest
    return t && typeof t.token === 'string' && Array.isArray(t.questions) ? t : null
  } catch {
    return null
  }
}

export function saveTest(t: StoredTest) {
  try {
    localStorage.setItem(KEY, JSON.stringify(t))
  } catch {
    // Storage full or blocked (private mode): the test still works, it just won't survive a refresh.
  }
}

export function clearTest() {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}

/** "Physics & Chemistry", "UTME mix", "Biology"… for a test in progress. */
export function storedTestLabel(t: Pick<StoredTest, 'subject' | 'subjects'>): string {
  return t.subjects?.length ? subjectsLabel(t.subjects) : SUBJECT_LABEL[t.subject]
}

export function secondsLeft(t: Pick<StoredTest, 'clientStartedAt' | 'limitS'>, now = Date.now()) {
  return Math.max(0, Math.ceil((t.clientStartedAt + t.limitS * 1000 - now) / 1000))
}
