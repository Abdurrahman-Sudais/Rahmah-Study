'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { competePulse } from '@/app/(app)/compete/actions'

/** Challenges waiting for this student, kept fresh every 20 seconds and whenever the app comes back to the front. */
let count = 0
let sig = ''
let seeded = false
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

function set(n: number, s: string) {
  if (n === count && s === sig) return
  count = n
  sig = s
  listeners.forEach((l) => l())
}

async function poll() {
  if (document.visibilityState !== 'visible' || !navigator.onLine) return
  try {
    const r = await competePulse()
    set(r.waiting, r.sig)
  } catch {}
}

function subscribe(l: () => void) {
  listeners.add(l)
  if (!timer) {
    timer = setInterval(poll, 20_000)
    document.addEventListener('visibilitychange', poll)
    window.addEventListener('focus', poll)
  }
  return () => {
    listeners.delete(l)
    if (!listeners.size && timer) {
      clearInterval(timer)
      timer = null
      document.removeEventListener('visibilitychange', poll)
      window.removeEventListener('focus', poll)
    }
  }
}

/** Check now, e.g. right after playing or declining a challenge. */
export function refreshWaiting() {
  void poll()
}

/** Changes whenever one of this student's challenges moves on. */
export function useCompeteSig(): string {
  return useSyncExternalStore(subscribe, () => sig, () => '')
}

export function useWaitingCount(initial: number): number {
  if (!seeded) {
    count = initial
    seeded = true
  }
  return useSyncExternalStore(subscribe, () => count, () => initial)
}

/** Refreshes the Compete pages by themselves when a challenge arrives or is answered. */
export function useRefreshOnChange(n: string) {
  const router = useRouter()
  const path = usePathname()
  useEffect(() => {
    if (path.startsWith('/compete')) router.refresh()
    // Only when the count changes, not on every page change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])
}

export function Badge({ n, className = '' }: { n: number; className?: string }) {
  if (n <= 0) return null
  return (
    <span className={`grid h-[18px] min-w-[18px] place-items-center rounded-full bg-wrong px-1 text-[11px] leading-none font-bold text-on-primary ring-2 ring-surface ${className}`} aria-hidden="true">
      {n > 9 ? '9+' : n}
    </span>
  )
}
