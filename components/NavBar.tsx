'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wordmark } from '@/components/ui/Logo'
import { cx } from '@/lib/cx'
import { Badge, useWaitingCount } from '@/components/waiting-store'
import { Avatar } from '@/components/ui/Avatar'
import { OfflinePill } from '@/components/Offline'

export const NAV = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/study', label: 'Study', icon: 'book-open' },
  { href: '/practice', label: 'Practise', icon: 'target' },
  { href: '/compete', label: 'Compete', icon: 'trophy' },
  { href: '/progress', label: 'Progress', icon: 'bar-chart' },
] as const

export function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path.startsWith(href)
}

/** Figma "Nav Bar": wordmark left, Rahmah's avatar (rose ring) right; desktop adds text links. */
export function NavBar({ name, avatarUrl = null, waiting = 0 }: { name: string; avatarUrl?: string | null; waiting?: number }) {
  const path = usePathname()
  const count = useWaitingCount(waiting)
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-10">
        <Link href="/" aria-label="Rahmah’s Prep Room, home">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-6">
          <OfflinePill />
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-6">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(path, n.href) ? 'page' : undefined}
                    className={cx(
                      'relative text-label transition-colors after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:origin-left after:rounded-full after:bg-primary after:transition-transform after:duration-300',
                      isActive(path, n.href) ? 'text-primary after:scale-x-100' : 'text-muted after:scale-x-0 hover:text-ink',
                    )}
                  >
                    {n.label}
                    {n.href === '/compete' && <Badge n={count} className="absolute -top-2.5 -right-4" />}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link
            href="/settings"
            aria-label={`${name}’s settings`}
            className="grid size-11 place-items-center rounded-full"
          >
            {/* 36px avatar inside a 44px tap area. */}
            <Avatar name={name} url={avatarUrl} size={36} />
          </Link>
        </div>
      </div>
    </header>
  )
}
