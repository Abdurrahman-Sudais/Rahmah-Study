'use client'
import { registerPhone } from '@/app/(app)/settings/actions'
import { publicEnv } from '@/lib/env'

export type PushState = 'unsupported' | 'blocked' | 'off' | 'on'

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Is this phone set up to receive reminders? */
export async function pushState(): Promise<PushState> {
  if (!supported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'off'
  const reg = await navigator.serviceWorker.getRegistration('/')
  return (await reg?.pushManager.getSubscription()) ? 'on' : 'off'
}

/** The public key as the bytes the browser wants. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '='))
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/**
 * Asks permission if needed (must be called from a tap), then registers this phone with the server.
 * Safe to call again: it re-sends the same registration.
 */
export async function turnOnPush(): Promise<PushState | 'failed'> {
  const key = publicEnv.vapidPublicKey()
  if (!supported() || !key) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'denied') return 'blocked'
  if (permission !== 'granted') return 'off'
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    const reg = await navigator.serviceWorker.ready
    const options = { userVisibleOnly: true, applicationServerKey: keyBytes(key) }
    let sub
    try {
      sub = await reg.pushManager.subscribe(options)
    } catch {
      // Registered earlier with a different key: start over.
      await (await reg.pushManager.getSubscription())?.unsubscribe()
      sub = await reg.pushManager.subscribe(options)
    }
    return (await registerPhone(sub.toJSON())).ok ? 'on' : 'failed'
  } catch {
    return 'failed'
  }
}

export const PUSH_HELP: Record<'unsupported' | 'blocked' | 'off' | 'failed', string> = {
  unsupported: 'This browser can’t show reminders. Open the app in Chrome on your phone.',
  blocked: 'Notifications are blocked. In Chrome, tap the icon beside the web address, then Permissions, and allow Notifications. If you installed the app, long-press its icon, tap App info, then Notifications.',
  off: 'Reminders need permission to show notifications. Tap to try again.',
  failed: 'Couldn’t set up this phone. Check your connection and try again.',
}
