import type { Choice, PublicQuestion, TestSubject } from './types'

const KEY = 'rpr-test-v1'

export interface StoredTest {
  token: string
  subject: TestSubject
  questions: PublicQuestion[]
  limitS: number
  /** Device clock when the test began; the countdown runs from this so refreshes don't reset it. */
  clientStartedAt: number
  answers: Record<string, Choice>
  current: number
  /** Set when a submit couldn't reach the server; retried when she's back online. */
  pendingSubmit?: boolean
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

export function secondsLeft(t: Pick<StoredTest, 'clientStartedAt' | 'limitS'>, now = Date.now()) {
  return Math.max(0, Math.ceil((t.clientStartedAt + t.limitS * 1000 - now) / 1000))
}
