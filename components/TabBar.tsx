'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from '@/components/ui/Icon'
import { NAV, isActive } from '@/components/NavBar'
import { cx } from '@/lib/cx'

/** Figma "Tab Bar": mobile bottom navigation. Hidden on desktop and during a test. */
export function TabBar() {
  const path = usePathname()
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
                className={cx('flex h-12 w-full flex-col items-center justify-center gap-1 rounded-md text-caption transition-colors active:bg-subtle', on ? 'text-primary' : 'text-muted')}
              >
                <Icon name={n.icon} size={22} />
                {n.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
