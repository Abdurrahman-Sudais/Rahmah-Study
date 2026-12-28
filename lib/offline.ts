// Offline practice: the question bank lives on the phone, tests are built and marked here, and the
// results wait in a queue until the server can save them (it re-marks them with its own key).
import { scoreAttempt } from './scoring'
import { selectQuestions, type Rng } from './selection'
import { groupByPassage } from './passage-order'
import { orderSubjects, SUBJECTS, type Choice, type Explanation, type PublicQuestion, type Subject, type TestSubject } from './types'

export interface BankQuestion extends PublicQuestion {
  answer: Choice
  explanation?: Explanation | undefined
}
export interface Bank {
  savedAt: number
  questions: BankQuestion[]
}

/** A test marked on the phone. `attemptId` is set once the server has saved it. */
export interface LocalResult {
  localId: string
  subject: TestSubject
  subjects: Subject[]
  ids: string[]
  answers: Record<string, Choice>
  durationS: number
  limitS: number
  startedAt: number
  createdAt: number
  total: number
  correct: number
  bySubject: Partial<Record<Subject, { total: number; correct: number }>>
  attemptId?: string
  /** The student's name, for the results screen when it's opened offline. */
  name?: string
  /** Set if the server refused it for good (e.g. signed out of a different account); it stays viewable here. */
  syncError?: string
}

const RESULTS_KEY = 'rpr-offline-results-v1'
const KEEP_SYNCED = 20 // synced results kept on the phone for viewing; unsynced ones are never dropped
const BANK_MAX_AGE_MS = 12 * 60 * 60 * 1000

// Small things (results waiting to sync) live in localStorage. The question bank, about 3 MB with its
// explanations, is too big for localStorage's ~5 MB limit (which counts every character twice), so it
// lives in IndexedDB.
function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false // storage full or blocked
  }
}

const IDB_NAME = 'rpr-offline'
const IDB_STORE = 'kv'
const BANK_KEY = 'bank-v3'
const OLD_BANK_KEYS = ['rpr-bank-v1', 'rpr-bank-v2'] // the bank used to live in localStorage

let dbPromise: Promise<IDBDatabase | null> | null = null
function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  dbPromise ??= new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  }).then((db) => {
    if (!db) dbPromise = null // try again next time (e.g. private mode was switched off)
    return db
  })
  return dbPromise
}

function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null)
        try {
          const tx = db.transaction(IDB_STORE, mode)
          const req = run(tx.objectStore(IDB_STORE))
          tx.oncomplete = () => resolve(mode === 'readonly' ? ((req.result as T | undefined) ?? null) : (true as T))
          tx.onerror = tx.onabort = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

// ───────────── question bank ─────────────

let bankMemo: Bank | null = null

/** The bank saved on this phone, or null if there isn't one yet. */
export async function loadBank(): Promise<Bank | null> {
  if (bankMemo) return bankMemo
  const b = await idb<Bank>('readonly', (s) => s.get(BANK_KEY))
  bankMemo = b && Array.isArray(b.questions) && b.questions.length ? b : null
  return bankMemo
}

let refreshing: Promise<boolean> | null = null

/** Downloads the bank if it's missing or older than 6 hours. Quietly does nothing offline or signed out. */
export function refreshBank(force = false): Promise<boolean> {
  refreshing ??= doRefresh(force).finally(() => (refreshing = null))
  return refreshing
}

async function doRefresh(force: boolean): Promise<boolean> {
  try {
    for (const k of OLD_BANK_KEYS) localStorage.removeItem(k)
  } catch {}
  const have = await loadBank()
  if (!force && have && Date.now() - have.savedAt < BANK_MAX_AGE_MS) return true
  if (typeof navigator !== 'undefined' && !navigator.onLine) return Boolean(have)
  try {
    const res = await fetch('/api/bank', { cache: 'no-store' })
    if (!res.ok) return Boolean(have)
    const data = (await res.json()) as { questions?: BankQuestion[] }
    if (!data.questions?.length) return Boolean(have)
    const bank: Bank = { savedAt: Date.now(), questions: data.questions }
    const saved = await idb<boolean>('readwrite', (s) => s.put(bank, BANK_KEY))
    if (saved) bankMemo = bank
    return Boolean(saved) || Boolean(have)
  } catch {
    return Boolean(have)
  }
}

/** Questions per subject in the bank on this phone. */
export function bankCounts(bank: Bank | null): Record<Subject, number> {
  const counts = Object.fromEntries(SUBJECTS.map((s) => [s, 0])) as Record<Subject, number>
  for (const q of bank?.questions ?? []) if (q.subject in counts) counts[q.subject]++
  return counts
}

// ───────────── building and marking a test (pure) ─────────────

/** Picks a test from the bank exactly as the server would. Answers are stripped from what the test screen gets. */
export function buildOfflineTest(bank: Bank, opts: { subjects: readonly Subject[]; count: number; shuffle: boolean; rng?: Rng }) {
  const subjects = orderSubjects(opts.subjects)
  const byId = new Map(bank.questions.map((q) => [q.id, q]))
  const picked = selectQuestions(bank.questions, { subjects, count: opts.count, shuffle: opts.shuffle, rng: opts.rng })
  if (!picked.length) return null
  // Same as the server: a passage's questions sit together.
  const ids = groupByPassage(picked, (id) => byId.get(id)?.passage?.id, (a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const questions: PublicQuestion[] = ids.map((id) => {
    const { answer: _answer, explanation: _explanation, ...q } = byId.get(id)!
    return q
  })
  const subject: TestSubject = subjects.length === 1 ? subjects[0] : 'mix'
  return { subject, subjects, questions }
}

/** Marks a test on the phone with the bank's answer key. */
export function markOffline(bank: Bank, ids: readonly string[], answers: Record<string, unknown>) {
  const byId = new Map(bank.questions.map((q) => [q.id, q]))
  const key = ids.map((id) => byId.get(id)).filter((q): q is BankQuestion => Boolean(q))
  return scoreAttempt(key, answers)
}

export function newLocalId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// ───────────── results waiting to sync ─────────────

export function loadResults(): LocalResult[] {
  return read<LocalResult[]>(RESULTS_KEY) ?? []
}
export function getResult(localId: string): LocalResult | null {
  return loadResults().find((r) => r.localId === localId) ?? null
}
export function saveResult(r: LocalResult) {
  const others = loadResults().filter((x) => x.localId !== r.localId)
  const all = [r, ...others].sort((a, b) => b.createdAt - a.createdAt)
  const unsynced = all.filter((x) => !x.attemptId)
  const synced = all.filter((x) => x.attemptId).slice(0, KEEP_SYNCED)
  write(RESULTS_KEY, [...unsynced, ...synced].sort((a, b) => b.createdAt - a.createdAt))
}
export function pendingCount() {
  return loadResults().filter((r) => !r.attemptId && !r.syncError).length
}

let syncing: Promise<number> | null = null

/** Sends every unsynced result to the server. Returns how many were saved. Safe to call often. */
export function syncResults(): Promise<number> {
  if (syncing) return syncing
  syncing = (async () => {
    let saved = 0
    for (const r of loadResults().filter((x) => !x.attemptId && !x.syncError)) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) break
      try {
        const res = await fetch('/api/test/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ localId: r.localId, subjects: r.subjects, ids: r.ids, answers: r.answers, durationS: r.durationS, limitS: r.limitS, startedAt: r.startedAt }),
        })
        if (res.status === 401) break // signed out: try again after signing in
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.attemptId) {
          saveResult({ ...r, attemptId: data.attemptId })
          saved++
        } else if (res.status === 400 || res.status === 410) {
          saveResult({ ...r, syncError: data.error ?? 'This test could not be saved.' })
        }
      } catch {
        break // network dropped: the rest wait for the next try
      }
    }
    return saved
  })().finally(() => {
    syncing = null
  })
  return syncing
}

/** A local result in the shape the Results screen uses. */
export function resultAsAttempt(r: LocalResult) {
  const iso = new Date(r.createdAt).toISOString()
  return {
    id: r.attemptId ?? r.localId,
    subject: r.subject,
    total: r.total,
    correct: r.correct,
    duration_s: r.durationS,
    time_limit_s: r.limitS,
    by_subject: r.bySubject,
    started_at: new Date(r.startedAt).toISOString(),
    created_at: iso,
  }
}
