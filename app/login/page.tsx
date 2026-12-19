import type { Metadata } from 'next'
import { LogoMark } from '@/components/ui/Logo'
import { LoginForm } from './LoginForm'
import { safeNext } from '@/lib/safe-next'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  const linkExpired = error === 'reset-link'
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-20 place-items-center rounded-lg bg-mint">
          <LogoMark size={56} />
        </span>
        <h1 className="text-h1">
          <span className="text-primary">Rahmah’s</span> Prep Room
        </h1>
        <p className="text-body text-muted">Your quiet study room for JAMB, WAEC and NECO practice.</p>
      </div>
      {linkExpired && (
        <p role="alert" className="rounded-md border border-rose bg-rose-tint p-4 text-body text-ink">
          That reset link has expired or was already used. Ask for a new one below, and open it on this same phone or computer.
        </p>
      )}
      {error === 'google' && (
        <p role="alert" className="rounded-md border border-rose bg-rose-tint p-4 text-body text-ink">
          Google sign-in didn’t finish. Please try again.
        </p>
      )}
      {error === 'not-allowed' && (
        <p role="alert" className="rounded-md border border-rose bg-rose-tint p-4 text-body text-ink">
          That Google account can’t use this app. Sign in with the email you were invited with.
        </p>
      )}
      <LoginForm next={safeNext(next)} initialMode={linkExpired ? 'forgot' : 'signin'} />
    </main>
  )
}
