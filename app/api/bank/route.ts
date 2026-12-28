import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { SUBJECTS } from '@/lib/types'
import { explanationsFor } from '@/lib/explanations'
import { withPassage } from '@/lib/passages'
import { isLive } from '@/lib/retired'
import { selectAll } from '@/lib/supabase/select-all'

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

  const admin = createAdminClient()
  const { data, error } = await selectAll((from, to) =>
    admin.from('questions').select('id, subject, source, question, options, answer').in('subject', [...SUBJECTS]).order('id').range(from, to),
  )
  if (error) return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 })
  const explained = await explanationsFor(data.map((q) => q.id as string))
  return NextResponse.json({ questions: data.filter((q) => isLive(q.id as string)).map((q) => withPassage({ ...(q as { id: string }), explanation: explained[q.id as string] })) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
