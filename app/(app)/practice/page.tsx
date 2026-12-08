import type { Metadata } from 'next'
import { SetupForm } from './SetupForm'
import { getProfile } from '@/lib/data'
import { isTestSubject } from '@/lib/types'

export const metadata: Metadata = { title: 'New practice test' }

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const [{ subject }, profile] = await Promise.all([searchParams, getProfile()])
  return <SetupForm name={profile.display_name} initialSubject={isTestSubject(subject) ? subject : 'mix'} />
}
