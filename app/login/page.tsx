import type { Metadata } from 'next'
import { LogoMark } from '@/components/ui/Logo'
import { LoginForm } from './LoginForm'
import { safeNext } from '@/lib/safe-next'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-20 place-items-center rounded-lg bg-mint">
          <LogoMark size={56} />
        </span>
        <h1 className="text-h1">
          <span className="text-primary">Rahmah’s</span> Prep Room
        </h1>
        <p className="text-body text-muted">Your quiet study room. Sign in with your email — no password needed.</p>
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-border bg-surface p-4 text-body">
          That sign-in link has expired or was already used. Request a new one below.
        </p>
      )}
      <LoginForm next={safeNext(next)} />
    </main>
  )
}
