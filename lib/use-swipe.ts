'use client'
import { useEffect, useRef } from 'react'

/**
 * Swipe left for the next question, right for the previous one. Only a clearly sideways swipe counts, so scrolling
 * up and down, tapping an option or scrolling a wide table never turns the page.
 */
export function useSwipe<T extends HTMLElement>(onNext: () => void, onPrev: () => void) {
  const ref = useRef<T>(null)
  const handlers = useRef({ onNext, onPrev })
  handlers.current = { onNext, onPrev }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; t: number } | null = null
    const down = (e: TouchEvent) => {
      const t = e.touches[0]
      // Something inside scrolls sideways (a table, a code block): leave that gesture to it.
      const scroller = (e.target as Element).closest?.('[data-swipe-ignore], pre, table')
      start = e.touches.length === 1 && !scroller ? { x: t.clientX, y: t.clientY, t: Date.now() } : null
    }
    const up = (e: TouchEvent) => {
      if (!start) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.x
      const dy = t.clientY - start.y
      const quick = Date.now() - start.t < 800
      start = null
      if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
      if (dx < 0) handlers.current.onNext()
      else handlers.current.onPrev()
    }
    const cancel = () => (start = null)
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', cancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [])

  return ref
}
