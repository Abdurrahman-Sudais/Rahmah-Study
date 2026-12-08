import { LogoMark } from '@/components/ui/Logo'

export const dynamic = 'force-static'

export default function Offline() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark size={56} />
      <h1 className="text-h2">You’re offline</h1>
      <p className="text-body text-muted">This page hasn’t been saved on your phone yet. A test you’ve already started keeps working offline — open it from Practise.</p>
      <a href="/test" className="rounded-md bg-primary px-5 py-3 text-label text-on-primary">
        Continue my test
      </a>
    </main>
  )
}
