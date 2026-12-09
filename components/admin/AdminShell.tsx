import Link from 'next/link'
import { LogoMark } from '@/components/ui/Logo'
import { Icon } from '@/components/ui/Icon'

export function AdminShell({ children, signOut }: { children: React.ReactNode; signOut?: () => Promise<void> }) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 md:px-10">
          <Link href="/admin" className="inline-flex items-center gap-2" aria-label="Admin dashboard">
            <LogoMark size={28} />
            <span className="text-h3 whitespace-nowrap">Prep Room</span>
            <span className="rounded-full bg-mint px-2 py-0.5 text-caption text-primary">Admin</span>
          </Link>
          {signOut && (
            <form action={signOut}>
              <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-sm px-3 text-label text-muted hover:bg-subtle hover:text-ink">
                <Icon name="log-out" size={18} /> Sign out
              </button>
            </form>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 md:px-10 md:pt-10">
        {children}
      </main>
    </>
  )
}
