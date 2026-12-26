import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getProfile, requireUser } from '@/lib/data'
import { isAdminEmail } from '@/lib/env'
import { AvatarPicker } from '@/app/(app)/settings/AvatarPicker'
import { WelcomeForm } from './WelcomeForm'
import { mySubjects } from '@/lib/types'

export const metadata: Metadata = { title: 'Welcome' }

/** Shown once, straight after sign-up: a photo, a name and the exam date. All of it can be changed later in Settings. */
export default async function WelcomePage() {
  const { email } = await requireUser()
  if (isAdminEmail(email)) redirect('/admin')
  const profile = await getProfile()
  if (profile.onboarded !== false) redirect('/')
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-h1">Welcome! 👋</h1>
        <p className="text-body text-muted">Let’s set up your profile. It takes a few seconds, and you can change it any time in Settings.</p>
      </div>
      <section className="flex flex-col gap-6 rounded-md border border-border bg-surface p-5">
        <div className="flex flex-col items-center gap-1 text-center">
          <AvatarPicker name={profile.display_name} url={profile.avatar_url ?? null} />
          <p className="text-small text-muted">Tap the circle to add a photo</p>
        </div>
        <WelcomeForm name={profile.display_name} jambDate={profile.jamb_date} subjects={profile.subjects?.length ? mySubjects(profile.subjects) : []} />
      </section>
    </main>
  )
}
