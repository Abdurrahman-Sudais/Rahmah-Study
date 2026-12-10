import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { SUBJECTS } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * The whole question bank for this app's subjects, answers included, so tests can be taken and marked offline.
 * Chosen trade-off: the answer key is on the phone (someone digging through storage could read it). Offline
 * results are still re-marked by the server's own key when they sync (see /api/test/sync).
 */
export async function GET() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims?.sub) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const { data, error } = await createAdminClient()
    .from('questions')
    .select('id, subject, source, question, options, answer')
    .in('subject', [...SUBJECTS])
    .order('id')
  if (error) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  return NextResponse.json({ questions: data ?? [] }, { headers: { 'Cache-Control': 'private, no-store' } })
}
