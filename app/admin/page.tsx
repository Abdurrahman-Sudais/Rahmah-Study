import { AdminOverview } from '@/components/admin/AdminViews'
import { WeeklyReportCard } from '@/components/admin/WeeklyReportCard'
import { loadStudents } from '@/lib/admin-data'
import { dateKey } from '@/lib/streak'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const today = dateKey(new Date())
  const students = await loadStudents(today)
  return (
    <div className="flex flex-col gap-8">
      <AdminOverview students={students} today={today} />
      <WeeklyReportCard />
    </div>
  )
}
