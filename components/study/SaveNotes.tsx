'use client'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

type State = 'hidden' | 'ready' | 'saving' | 'saved' | 'failed'

/** Saves a subject's notes on the phone, through the service worker, so they open with no internet. */
export function SaveNotes({ urls }: { urls: string[] }) {
  const [state, setState] = useState<State>('hidden')
  const key = urls.join()

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('caches' in window)) return
    let gone = false
    Promise.all([navigator.serviceWorker.ready, ...key.split(',').map((u) => caches.match(u, { ignoreVary: true }))])
      .then(([, ...hits]) => !gone && setState(hits.every(Boolean) ? 'saved' : 'ready'))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [key])

  async function save() {
    setState('saving')
    try {
      const reg = await navigator.serviceWorker.ready
      const saved = await new Promise<number>((resolve, reject) => {
        const { port1, port2 } = new MessageChannel()
        const timer = setTimeout(() => reject(new Error('timeout')), 120_000)
        port1.onmessage = (e) => {
          clearTimeout(timer)
          resolve(e.data.saved)
        }
        reg.active?.postMessage({ type: 'warm', urls }, [port2])
      })
      setState(saved === urls.length ? 'saved' : 'failed')
    } catch {
      setState('failed')
    }
  }

  if (state === 'hidden') return null
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {state === 'saved' ? (
        <p className="flex items-center gap-2 text-small text-muted">
          <Icon name="check" size={16} className="shrink-0 text-primary" /> Saved on this phone. You can read these with no internet.
        </p>
      ) : (
        <Button variant="secondary" onClick={save} disabled={state === 'saving'} className="w-full">
          {state === 'saving' ? 'Saving…' : 'Save to read offline'}
        </Button>
      )}
      {state === 'failed' && <p className="text-small">Some pages didn’t save. Check your internet and try again.</p>}
    </div>
  )
}
