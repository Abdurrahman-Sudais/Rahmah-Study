'use client'
import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { saveTest } from '@/lib/test-storage'
import type { Subject } from '@/lib/types'

export type StartBody = { subjects: Subject[]; count?: number; minutes?: number; shuffle?: boolean; mock?: boolean; topic?: number; mistakes?: boolean }

/** Starts a test straight from a button (a topic test, the JAMB mock) without going through the setup form. */
export function StartTestButton({ body, children, variant = 'primary', className, disabled }: { body: StartBody; children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost'; className?: string; disabled?: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/test/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shuffle: true, ...body }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not start the test.')
      saveTest({ token: data.token, subject: data.subject, subjects: data.subjects, questions: data.questions, limitS: data.limitS, clientStartedAt: Date.now(), answers: {}, current: 0 })
      router.push('/test')
    } catch (e) {
      setError(e instanceof TypeError ? 'No internet. Connect and try again.' : (e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Button variant={variant} className={className} onClick={start} disabled={busy || disabled}>
        {busy ? 'Getting questions…' : children}
      </Button>
      {error && (
        <p role="alert" className="text-small text-wrong">
          {error}
        </p>
      )}
    </div>
  )
}
