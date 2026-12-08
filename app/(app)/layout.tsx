import { NavBar } from '@/components/NavBar'
import { TabBar } from '@/components/TabBar'
import { getProfile } from '@/lib/data'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile()
  return (
    <>
      <NavBar name={profile.display_name} />
      <main id="main" className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        {children}
      </main>
      <TabBar />
    </>
  )
}
