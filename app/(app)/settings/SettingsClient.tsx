'use client'
import { useActionState, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Toggle } from '@/components/ui/Toggle'
import { clearTest } from '@/lib/test-storage'
import { resetProgress, saveJambDate, saveName, setDarkMode } from './actions'

export function NameForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(saveName, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="display-name" className="text-small text-muted">
        How the app greets you.
      </label>
      <div className="flex gap-3">
        <input
          id="display-name"
          name="display_name"
          defaultValue={initial}
          maxLength={40}
          required
          autoComplete="given-name"
          autoCapitalize="words"
          className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

export function JambDateForm({ initial }: { initial: string | null }) {
  const [state, action, pending] = useActionState(saveJambDate, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="jamb-date" className="text-small text-muted">
        Used for your “Days to JAMB” countdown on Home.
      </label>
      <div className="flex gap-3">
        <input
          id="jamb-date"
          name="jamb_date"
          type="date"
          defaultValue={initial ?? ''}
          className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

export function DarkModeRow({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [, start] = useTransition()
  function change(v: boolean) {
    setOn(v)
    document.documentElement.classList.toggle('dark', v) // instant; the server action persists it
    start(() => setDarkMode(v))
  }
  return (
    <>
      <label htmlFor="dark-mode" className="flex flex-1 flex-col gap-1">
        <span id="dark-title" className="text-body font-semibold">
          Dark mode
        </span>
        <span className="text-small text-muted">Easier on the eyes for night study</span>
      </label>
      <Toggle id="dark-mode" checked={on} onChange={change} label="Dark mode" />
    </>
  )
}

export function ResetProgress({ name }: { name: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState('')
  return (
    <>
      <Button variant="danger" className="self-start" onClick={() => ref.current?.showModal()}>
        Reset progress
      </Button>
      <p role="status" className="text-small text-muted">
        {msg}
      </p>
      <dialog ref={ref} aria-labelledby="reset-dlg-title" className="m-auto w-[calc(100%-32px)] max-w-[420px] rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 id="reset-dlg-title" className="text-h2">
            Reset all progress, {name}?
          </h2>
          <p className="text-body text-muted">Every test, score and your streak will be deleted. This can’t be undone.</p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" className="sm:flex-1" onClick={() => ref.current?.close()} autoFocus>
              Keep my progress
            </Button>
            <Button
              variant="danger"
              size="lg" className="sm:flex-1"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await resetProgress()
                  ref.current?.close()
                  if (r.ok) clearTest()
                  setMsg(r.ok ? 'Progress reset. A fresh start 🌱' : 'Couldn’t reset. Check your connection.')
                  router.refresh()
                })
              }
            >
              {pending ? 'Resetting…' : 'Yes, reset'}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  )
}
