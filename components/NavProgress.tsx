'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * A thin bar across the top that appears the moment a link is tapped and goes when the new page shows.
 * On slow mobile data a page can take a few seconds; without this the tap looked like it did nothing.
 */
export function NavProgress() {
  const path = usePathname()
  const search = useSearchParams().toString()
  const [busy, setBusy] = useState(false)

  useEffect(() => setBusy(false), [path, search])

  useEffect(() => {
    let stop: ReturnType<typeof setTimeout> | undefined
    const onClick = (e: MouseEvent) => {
      // Next's links stop the browser's own navigation, so this listens before they do (capture) and ignores that.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a')
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const to = new URL(a.href, location.href)
      if (to.origin !== location.origin) return
      // Same page (or just a #section on it): nothing to wait for.
      if (to.pathname === location.pathname && to.search === location.search) return
      setBusy(true)
      clearTimeout(stop)
      stop = setTimeout(() => setBusy(false), 20_000) // never stuck on screen
    }
    document.addEventListener('click', onClick, true)
    return () => {
      clearTimeout(stop)
      document.removeEventListener('click', onClick, true)
    }
  }, [])

  if (!busy) return null
  return (
    <div role="progressbar" aria-label="Opening page" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-mint">
      <div className="nav-progress h-full w-1/3 rounded-full bg-primary" />
    </div>
  )
}
