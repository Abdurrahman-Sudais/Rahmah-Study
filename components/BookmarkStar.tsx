'use client'
import { useEffect, useState, useTransition } from 'react'
import { savedOf, setSaved } from '@/app/(app)/saved/actions'
import { useOffline } from '@/components/Offline'
import { cx } from '@/lib/cx'

/** A star that saves a question or notes page to "Saved". Loads its own state, so pages can stay cached. */
export function BookmarkStar({ item, className }: { item: string; className?: string }) {
  const offline = useOffline()
  const [on, setOn] = useState<boolean | null>(null)
  const [, start] = useTransition()

  useEffect(() => {
    let gone = false
    setOn(null)
    savedOf([item])
      .then((s) => !gone && setOn(s.includes(item)))
      .catch(() => !gone && setOn(false))
    return () => {
      gone = true
    }
  }, [item])

  const toggle = () => {
    const next = !on
    setOn(next)
    start(async () => {
      const r = await setSaved(item, next).catch(() => ({ ok: false }))
      if (!r.ok) setOn(!next)
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={on === null || offline}
      aria-pressed={!!on}
      aria-label={on ? 'Remove from saved' : 'Save for later'}
      title={offline ? 'Saving needs internet' : on ? 'Saved' : 'Save for later'}
      className={cx('inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-md px-2 text-label transition disabled:opacity-40', on ? 'text-rose' : 'text-muted hover:text-ink', className)}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 2.8l2.83 5.74 6.33.92-4.58 4.46 1.08 6.3L12 17.25l-5.66 2.97 1.08-6.3L2.84 9.46l6.33-.92z" />
      </svg>
      <span className="hidden sm:inline">{on ? 'Saved' : 'Save'}</span>
    </button>
  )
}
