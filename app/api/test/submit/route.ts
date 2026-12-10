import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyTestToken } from '@/lib/test-token'
import { saveAttempt } from '@/lib/save-attempt'
import { serverEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

// Offline submissions are queued on the device, so allow a generous window after the deadline.
const LATE_GRACE_MS = 7 * 24 * 60 * 60 * 1000

/** Submits a test that was started online (it carries the server's signed token). */
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const uid = auth?.claims?.sub
  if (!uid) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { token?: unknown; answers?: unknown; durationS?: unknown } | null
  const t = verifyTestToken(body?.token, serverEnv.testTokenSecret())
  if (!t || t.uid !== uid) return NextResponse.json({ error: 'This test could not be verified.' }, { status: 400 })
  if (Date.now() > t.startedAt + t.limitS * 1000 + LATE_GRACE_MS) {
    return NextResponse.json({ error: 'This test is too old to submit.' }, { status: 410 })
  }
  const answers = body?.answers && typeof body.answers === 'object' ? (body.answers as Record<string, unknown>) : {}
  // Duration comes from the server clock, capped at the time limit.
  const durationS = Math.min(t.limitS, Math.max(0, Math.round((Date.now() - t.startedAt) / 1000)), Number(body?.durationS) || Infinity)

  const r = await saveAttempt({ uid, subject: t.subject, ids: t.ids, answers, durationS, limitS: t.limitS, startedAt: t.startedAt, nonce: t.nonce })
  return 'error' in r ? NextResponse.json({ error: r.error }, { status: r.status }) : NextResponse.json(r)
}
