import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { saveAttempt } from '@/lib/save-attempt'
import { orderSubjects, TIME_LIMITS_MIN, type TestSubject } from '@/lib/types'

export const dynamic = 'force-dynamic'

const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000 // an offline test can wait up to 60 days to sync

/**
 * Saves a test that was taken offline. The phone marked it already, but the server marks it again with its
 * own answer key, so the saved score never depends on the device. Safe to retry: localId makes it idempotent.
 */
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const localId = typeof b?.localId === 'string' && /^[\w-]{6,64}$/.test(b.localId) ? b.localId : null
  const ids = Array.isArray(b?.ids) ? [...new Set(b.ids.filter((x): x is string => typeof x === 'string' && x.length <= 40))] : []
  const subjects = orderSubjects(Array.isArray(b?.subjects) ? b.subjects : [])
  const limitS = Number(b?.limitS)
  const startedAt = Number(b?.startedAt)
  const now = Date.now()
  if (
    !localId ||
    ids.length === 0 ||
    ids.length > 100 ||
    subjects.length === 0 ||
    !TIME_LIMITS_MIN.some((m) => m * 60 === limitS) ||
    !Number.isFinite(startedAt) ||
    startedAt > now + 5 * 60 * 1000 ||
    startedAt < now - MAX_AGE_MS
  ) {
    return NextResponse.json({ error: 'This offline test could not be saved.' }, { status: 400 })
  }
  const answers = b?.answers && typeof b.answers === 'object' ? (b.answers as Record<string, unknown>) : {}
  const durationS = Math.min(limitS, Math.max(0, Math.round(Number(b?.durationS) || 0)))
  const subject: TestSubject = subjects.length === 1 ? subjects[0] : 'mix'

  const r = await saveAttempt({ uid, subject, ids, answers, durationS, limitS, startedAt, nonce: `offline-${uid}-${localId}` })
  return 'error' in r ? NextResponse.json({ error: r.error }, { status: r.status }) : NextResponse.json(r)
}
