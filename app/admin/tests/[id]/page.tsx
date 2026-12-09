import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AttemptDetail } from '@/components/admin/AdminViews'
import { loadAttempt } from '@/lib/admin-data'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Test answers' }

export default async function AdminTestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const data = await loadAttempt(id) // checks admin first
  if (!data) notFound()
  const { data: profile } = await createAdminClient().from('profile').select('display_name').eq('user_id', data.attempt.user_id).maybeSingle()
  return <AttemptDetail a={data.attempt} who={{ id: data.attempt.user_id, name: (profile?.display_name as string | undefined) ?? 'Student' }} questions={data.questions} />
}
