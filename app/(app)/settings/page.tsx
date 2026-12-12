import type { Metadata } from 'next'
import { SettingsView } from '@/components/views/SettingsView'
import { getProfile, requireUser } from '@/lib/data'
import { getReminder } from '@/lib/push'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const { uid, email } = await requireUser()
  const [profile, reminder] = await Promise.all([getProfile(), getReminder(uid)])
  return <SettingsView email={email} profile={profile} reminder={reminder} />
}
