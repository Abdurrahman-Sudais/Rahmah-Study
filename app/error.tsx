'use client'
import { useEffect } from 'react'
import { Button } from '@/components/ui/Button'

/** Shown instead of a blank crash page when something fails on the server. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <main id="main" className="mx-auto flex min-h-[60dvh] max-w-[420px] flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-h2">Something went wrong</h1>
      <p className="text-body text-muted">Sorry, Rahmah. This page couldn’t load. Check your connection and try again. Your saved test is safe on this phone.</p>
      <Button onClick={reset}>Try again</Button>
      {error.digest && <p className="text-caption text-muted">Error code {error.digest}</p>}
    </main>
  )
}
