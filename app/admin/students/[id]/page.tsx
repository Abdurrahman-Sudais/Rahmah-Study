import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StudentDetail } from '@/components/admin/AdminViews'
import { loadStudent } from '@/lib/admin-data'
import { dateKey } from '@/lib/streak'
import { renameStudent } from '../../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Student' }

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const today = dateKey(new Date())
  const s = await loadStudent(id, today)
  if (!s) notFound()
  return <StudentDetail s={s} today={today} renameAction={renameStudent} />
}
