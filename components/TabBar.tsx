'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from '@/components/ui/Icon'
import { NAV, isActive } from '@/components/NavBar'
import { cx } from '@/lib/cx'
import { Badge, useCompeteSig, useRefreshOnChange, useWaitingCount } from '@/components/waiting-store'

/** Figma "Tab Bar": mobile bottom navigation. Hidden on desktop and during a test. */
export function TabBar({ waiting = 0 }: { waiting?: number }) {
  const path = usePathname()
  const count = useWaitingCount(waiting)
  useRefreshOnChange(useCompeteSig())
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto flex h-16 max-w-[480px] items-center gap-1 px-2">
        {NAV.map((n) => {
          const on = isActive(path, n.href)
          return (
            <li key={n.href} className="min-w-0 flex-1">
              <Link
                href={n.href}
                aria-current={on ? 'page' : undefined}
                className={cx('flex h-12 w-full flex-col items-center justify-center gap-1 rounded-md text-caption transition active:scale-95 active:bg-subtle', on ? 'text-primary' : 'text-muted')}
              >
                <span className={cx('relative grid h-7 w-12 place-items-center rounded-full transition-all duration-300', on ? 'bg-mint scale-100' : 'scale-90')}>
                  <Icon name={n.icon} size={22} />
                  {n.href === '/compete' && <Badge n={count} className="absolute -top-1 right-1" />}
                </span>
                {n.label}
                {n.href === '/compete' && count > 0 && <span className="sr-only">, {count} challenge{count === 1 ? '' : 's'} waiting</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
