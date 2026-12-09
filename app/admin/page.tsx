import { AdminOverview } from '@/components/admin/AdminViews'
import { loadStudents } from '@/lib/admin-data'
import { dateKey } from '@/lib/streak'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const today = dateKey(new Date())
  const students = await loadStudents(today)
  return <AdminOverview students={students} today={today} />
}
