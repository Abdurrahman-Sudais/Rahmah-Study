import type { Metadata } from 'next'
import { TestRunner } from '@/components/test/TestRunner'
import { getProfile } from '@/lib/data'

export const metadata: Metadata = { title: 'Test in progress' }

export default async function TestPage() {
  const profile = await getProfile()
  return <TestRunner name={profile.display_name} />
}
