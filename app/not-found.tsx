import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[60dvh] max-w-[420px] flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-h2">Page not found</h1>
      <p className="text-body text-muted">That test or page doesn’t exist.</p>
      <Link href="/" className="inline-flex min-h-11 items-center px-3 text-label text-primary underline">
        Back home
      </Link>
    </main>
  )
}
