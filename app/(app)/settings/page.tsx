import type { Metadata } from 'next'
import { SettingsView } from '@/components/views/SettingsView'
import { getProfile, requireUser } from '@/lib/data'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const [{ email }, profile] = await Promise.all([requireUser(), getProfile()])
  return <SettingsView email={email} profile={profile} />
}
