import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { requireAdmin } from '@/lib/admin-data'
import { adminSignOut } from './actions'

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin() // non-admins get a 404 before anything renders
  return <AdminShell signOut={adminSignOut}>{children}</AdminShell>
}
