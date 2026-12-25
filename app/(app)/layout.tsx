import { NavBar } from '@/components/NavBar'
import { TabBar } from '@/components/TabBar'
import { redirect } from 'next/navigation'
import { getProfile, requireUser } from '@/lib/data'
import { isAdminEmail } from '@/lib/env'
import { waitingCount } from '@/app/(app)/compete/actions'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // The admin's account isn't a student: send them to the dashboard instead of an empty Home.
  if (isAdminEmail((await requireUser()).email)) redirect('/admin')
  const [profile, waiting] = await Promise.all([getProfile(), waitingCount().catch(() => 0)])
  // New students see the one-time welcome screen first.
  if (profile.onboarded === false) redirect('/welcome')
  return (
    <>
      <NavBar name={profile.display_name} avatarUrl={profile.avatar_url ?? null} waiting={waiting} />
      <main id="main" className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        {children}
      </main>
      <TabBar waiting={waiting} />
    </>
  )
}
