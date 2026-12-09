import type { Metadata } from 'next'
import { LogoMark } from '@/components/ui/Logo'
import { ResetForm } from './ResetForm'

export const metadata: Metadata = { title: 'Choose a new password' }

/** Where the password-reset email lands (via /auth/callback, which signs her in for the reset). */
export default function ResetPasswordPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-20 place-items-center rounded-lg bg-mint">
          <LogoMark size={56} />
        </span>
        <h1 className="text-h1">Choose a new password</h1>
        <p className="text-body text-muted">You’ll use it to sign in from now on.</p>
      </div>
      <ResetForm />
    </main>
  )
}
