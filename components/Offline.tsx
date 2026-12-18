'use client'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Icon } from '@/components/ui/Icon'

// Offline mode: what can't work without internet is shown faded with a short reason, instead of failing when tapped.

const subscribe = (cb: () => void) => {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}
/** True while the phone has no connection. Always false on the server and in the first render. */
export function useOffline() {
  return useSyncExternalStore(subscribe, () => !navigator.onLine, () => false)
}

/** Wraps something that needs the internet: faded and untouchable while offline, with the reason on top. */
export function NeedsInternet({ children, className, label = 'Needs internet' }: { children: ReactNode; className?: string; label?: string }) {
  const offline = useOffline()
  return (
    <div className={cx('relative', className)}>
      <div className={cx(offline && 'pointer-events-none select-none opacity-40 blur-[1px]')} aria-disabled={offline || undefined} inert={offline || undefined}>
        {children}
      </div>
      {offline && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-caption text-bg shadow-sm">
            <Icon name="wifi_off" size={14} /> {label}
          </span>
        </span>
      )}
    </div>
  )
}

/** Is this page saved on the phone? null until known. */
function useSaved(href: string, offline: boolean) {
  const [saved, setSaved] = useState<boolean | null>(null)
  useEffect(() => {
    if (!offline || !('caches' in window)) return
    let live = true
    caches
      .match(href, { ignoreVary: true })
      .then((hit) => live && setSaved(Boolean(hit)))
      .catch(() => live && setSaved(false))
    return () => {
      live = false
    }
  }, [href, offline])
  return offline ? saved : true
}

/** A link to a page that only opens offline if it was saved: offline and not saved, it's faded and says so. */
export function SavedLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const offline = useOffline()
  const saved = useSaved(href, offline)
  if (saved === false)
    return (
      <div className={cx(className, 'relative cursor-not-allowed opacity-45')} aria-disabled="true" title="Not saved on this phone">
        {children}
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-caption text-muted">
          <Icon name="wifi_off" size={12} /> Not saved
        </span>
      </div>
    )
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  )
}

/** A small "Offline" pill for the header, so it's clear why some things are faded. */
export function OfflinePill() {
  const offline = useOffline()
  if (!offline) return null
  return (
    <span role="status" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-caption text-muted">
      <Icon name="wifi_off" size={14} /> Offline
    </span>
  )
}
