'use client'
import { useEffect } from 'react'
import { refreshBank, syncResults } from '@/lib/offline'

/** The main pages, saved on the phone so the app opens with no internet. */
const OFFLINE_PAGES = ['/', '/study', '/practice', '/progress', '/settings', '/test', '/offline-result', '/offline']
const WARMED_KEY = 'rpr-pages-saved-at'
const WARM_EVERY_MS = 12 * 60 * 60 * 1000

/**
 * Keeps the app usable offline: registers the service worker, sends tests taken offline once the connection is back,
 * and keeps the saved pages and question bank fresh. The big downloads wait until the app is idle, so on slow mobile
 * data they never hold up what the student just tapped.
 */
export function ServiceWorker() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const online = () => {
      syncResults() // small, and their scores matter
      clearTimeout(timer)
      timer = setTimeout(() => whenIdle(() => {
        refreshBank()
        warmPages()
      }), 8000)
    }
    online()
    window.addEventListener('online', online)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', online)
    }
  }, [])
  return null
}

function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 10_000 })
  else run()
}

function warmPages() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !navigator.onLine) return
  // Signed-out visitors would only cache the login redirect; the worker skips redirects anyway.
  if (location.pathname.startsWith('/login')) return
  navigator.serviceWorker
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => {
      // Pages are re-saved when they're visited anyway; a full refresh twice a day is plenty.
      try {
        if (Date.now() - Number(localStorage.getItem(WARMED_KEY) ?? 0) < WARM_EVERY_MS) return
        localStorage.setItem(WARMED_KEY, String(Date.now()))
      } catch {}
      reg.active?.postMessage({ type: 'warm', urls: OFFLINE_PAGES, quiet: true })
    })
    .catch(() => {})
}
