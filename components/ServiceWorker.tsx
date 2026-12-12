'use client'
import { useEffect } from 'react'
import { refreshBank, syncResults } from '@/lib/offline'

/** The main pages, saved on the phone so the app opens with no internet. */
const OFFLINE_PAGES = ['/', '/study', '/practice', '/progress', '/settings', '/test', '/offline-result', '/offline']

/**
 * Keeps the app usable offline: registers the service worker, asks it to save the main pages,
 * keeps the question bank on the phone fresh, and sends tests taken offline once the connection is back.
 */
export function ServiceWorker() {
  useEffect(() => {
    const online = () => {
      syncResults()
      refreshBank()
      warmPages()
    }
    online()
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [])
  return null
}

function warmPages() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !navigator.onLine) return
  // Signed-out visitors would only cache the login redirect; the worker skips redirects anyway.
  if (location.pathname.startsWith('/login')) return
  navigator.serviceWorker
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => reg.active?.postMessage({ type: 'warm', urls: OFFLINE_PAGES }))
    .catch(() => {})
}
